/* 바이오 파이터즈 — 대전 격투 시험장 (v3 순수 동작 에셋)
   캔버스 논리 크기 960×540, 게임 논리는 1초 60틱.
   프레임 번호: 시트 s(1~6)의 f번째(1~12) → (s-1)*12 + (f-1). 아틀라스 좌표는 발바닥 기준이며 크기가 고르게 맞춰져 있다. */
(function () {
'use strict';
const W = 960, H = 540, GROUND = 474, STAGE_W = 1560;
const A = window.BF_ATLAS, SUBS = window.BF_SUBS;
const $ = (s) => document.querySelector(s);
const rnd = Math.random, clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const F = (s, f) => (s - 1) * 12 + (f - 1);

/* ───────── 프레임 이름 (동작 보기용) ───────── */
const FRAME_KO = [];
(function () {
  const n = {
    1: Array(12).fill('대기'), 2: Array(12).fill('걷기'),
    3: ['약 피격', '강 피격 1', '강 피격 2', '피격 회복', '공중 피격', '떨어짐', '바닥 충돌', '다운', '기상 1', '기상 2', '기상 3', '기상 끝'],
    4: ['대시 시작', '대시 1', '대시 2', '대시 3', '구르기 시작', '구르기', '백 스텝 1', '백 스텝 2', '서서 가드', '앉기', '앉아 가드', '캔슬 자세'],
    5: ['약 펀치', '강 펀치', '어퍼컷', '펀치 회수', '약 킥', '킥 준비', '강 돌려차기', '킥 회수', '하단 준비', '하단 털기 1', '하단 털기 2', '하단 회수'],
    6: ['잡기 뻗기', '잡아 들기', '내리꽂기', '뒤로 던지기', '점프 도약', '공중 웅크림', '역가드 공중기', '착지', '시전 포즈 (팔 들기)', '시전 포즈 (손바닥)', '시전 포즈 (찌르기)', '시전 끝']
  };
  for (let s = 1; s <= 6; s++) for (let f = 1; f <= 12; f++) FRAME_KO[F(s, f)] = n[s][f - 1];
})();

/* ───────── 캐릭터 ───────── */
const CH = {
  nk: {
    key: 'nk', name: 'NK 세포', en: 'NATURAL KILLER', col: '#5ee0ff', col2: '#c9f6ff', hp: 1000, hw: 40,
    walk: 3.2, back: 2.7, run: 7.8, jv: 15.8, jx: 4.1, dmg: 1.0, weight: 1.0,
    blurb: '빠른 면역 세포. 장풍·대공·돌진 킥으로 몰아붙이는 정석형이에요.'
  },
  cv: {
    key: 'cv', name: '코로나 바이러스', en: 'CORONAVIRUS', col: '#ff4d6d', col2: '#ffb3c1', hp: 1000, hw: 50,
    walk: 2.6, back: 2.2, run: 6.6, jv: 15.2, jx: 3.7, dmg: 1.12, weight: 1.15,
    blurb: '느리지만 한 방이 무거운 병원체. 커맨드 잡기와 돌진으로 압박해요.'
  },
  tc: {
    key: 'tc', name: '세포독성 T세포', en: 'KILLER T CELL', col: '#8fb4ff', col2: '#e3ebff', hp: 1000, hw: 40, reachP: 1.45,
    walk: 3.0, back: 2.5, run: 7.4, jv: 15.6, jx: 4.0, dmg: 1.05, weight: 1.0,
    blurb: '검을 든 면역 세포. 펀치 버튼이 검 베기라 공격이 길게 닿는 밸런스형이에요.'
  },
  fl: {
    key: 'fl', name: '인플루엔자', en: 'INFLUENZA', col: '#5dff8a', col2: '#c8ffd6', hp: 960, hw: 38,
    walk: 3.7, back: 3.1, run: 9.2, jv: 16.6, jx: 4.6, dmg: 0.98, weight: 0.9,
    blurb: '아주 빠른 닌자형 바이러스. 표창과 순간이동으로 상대 뒤로 돌아가요.'
  },
  ne: {
    key: 'ne', name: '호중구', en: 'NEUTROPHIL', col: '#7fc8ff', col2: '#e6f3ff', hp: 1080, hw: 46,
    walk: 2.8, back: 2.3, run: 7.0, jv: 15.0, jx: 3.8, dmg: 1.06, weight: 1.12,
    blurb: '방패를 든 선봉대 면역 세포. 그물(NET)로 묶고 탐식 잡기로 삼켜요.'
  },
  hv: {
    key: 'hv', name: 'HIV', en: 'HIV RETROVIRUS', col: '#ff3d6e', col2: '#ffc2d2', hp: 940, hw: 38, reachP: 1.2,
    walk: 3.6, back: 3.0, run: 9.0, jv: 16.4, jx: 4.5, dmg: 1.0, weight: 0.92,
    blurb: '쌍단검 암살자형 바이러스. 숨었다가 하단 찌르기와 난도질로 파고들어요.'
  }
};
const CHARS = ['nk', 'cv', 'tc', 'fl', 'ne', 'hv'];
const RIVAL = { nk: 'cv', cv: 'nk', tc: 'fl', fl: 'tc', ne: 'hv', hv: 'ne' };

/* ───────── 기술 ─────────
   seq: [[프레임, 틱], ...]  act: 판정이 나오는 구간 번호들  box: [앞x0, 앞x1, 높이0, 높이1] */
const MV = {
  A:  { ko: '약 펀치', reach: 'P', seq: [[F(5, 4), 3], [F(5, 1), 5], [F(5, 4), 6]], act: [1], box: [20, 128, 118, 172], dmg: 30, lv: 'high', hs: 15, bs: 11, push: 5, cancel: 1, chain: 1, sw: 1 },
  C:  { ko: '강 펀치', reach: 'P', seq: [[F(5, 4), 5], [F(5, 2), 7], [F(5, 4), 11]], act: [1], box: [20, 150, 112, 176], dmg: 72, lv: 'high', hs: 20, bs: 15, push: 7, cancel: 1, heavy: 1, sw: 1 },
  dC: { ko: '어퍼컷 (대공)', reach: 'P', seq: [[F(4, 10), 4], [F(5, 3), 9], [F(5, 4), 12]], act: [1], box: [0, 100, 50, 262], dmg: 80, lv: 'mid', hs: 22, bs: 15, push: 4, cancel: 1, heavy: 1, launch: [3, 13], sw: 2 },
  B:  { ko: '약 킥', seq: [[F(5, 8), 3], [F(5, 5), 6], [F(5, 8), 6]], act: [1], box: [20, 140, 55, 125], dmg: 34, lv: 'mid', hs: 15, bs: 11, push: 5, cancel: 1, chain: 1, sw: 1 },
  D:  { ko: '강 돌려차기', seq: [[F(5, 6), 5], [F(5, 7), 7], [F(5, 8), 12]], act: [1], box: [20, 168, 110, 196], dmg: 76, lv: 'high', hs: 20, bs: 15, push: 8, cancel: 1, heavy: 1, sw: 1 },
  dD: { ko: '하단 털기', seq: [[F(5, 9), 4], [F(5, 10), 4], [F(5, 11), 6], [F(5, 12), 13]], act: [1, 2], box: [20, 175, 0, 46], dmg: 66, lv: 'low', hs: 20, bs: 15, push: 6, cancel: 1, heavy: 1, launch: [2.5, 6], sweep: 1 },
  fA: { ko: '특수기 내려치기 (중단)', reach: 'P', seq: [[F(6, 9), 11], [F(6, 3), 6], [F(5, 4), 11]], act: [1], box: [20, 140, 40, 200], dmg: 62, lv: 'over', hs: 20, bs: 13, push: 6, cancel: 1, heavy: 1 },
  jA: { ko: '점프 공격 (역가드)', seq: [[F(6, 6), 3], [F(6, 7), 999]], act: [1], box: [-34, 125, -10, 110], dmg: 58, lv: 'over', hs: 18, bs: 12, push: 4, air: 1, actMax: 18 },
  grab: { ko: '잡기', seq: [[F(6, 1), 6], [F(6, 1), 12]], lv: 'throw', grabAt: 4 },
  thF: { ko: '앞잡기', seq: [[F(6, 2), 10], [F(6, 3), 18]], dmg: 110, lv: 'throw' },
  thB: { ko: '뒤잡기', seq: [[F(6, 2), 10], [F(6, 4), 18]], dmg: 110, lv: 'throw' },
  roll: { ko: '긴급 회피', seq: [[F(4, 5), 5], [F(4, 6), 13], [F(4, 5), 5]], inv: [0, 18] },
  bstep: { ko: '백 스텝', seq: [[F(4, 7), 6], [F(4, 8), 12]], inv: [0, 9] },
  gc: { ko: '가드 캔슬 날려 보내기', seq: [[F(4, 12), 5], [F(5, 2), 7], [F(5, 4), 10]], act: [1], box: [10, 150, 20, 210], dmg: 20, lv: 'mid', hs: 20, bs: 14, push: 10, launch: [4, 9], inv: [0, 11], nokill: 1, sw: 1 },
  max: { ko: 'MAX 발동', seq: [[F(4, 12), 10], [F(6, 9), 14], [F(4, 12), 6]], inv: [0, 22] },
  // ── NK 세포 ──
  nkProj: { ko: '퍼포린 슬래시', cmd: 'qcf', btn: 'P', seq: [[F(4, 12), 7], [F(6, 10), 16], [F(6, 12), 9]], proj: { at: 1, kind: 'blade', v: [6.5, 9.5], dmg: 72 }, special: 1 },
  nkDP: { ko: '그랜자임 어퍼', cmd: 'dp', btn: 'P', seq: [[F(4, 10), 3], [F(5, 3), 22], [F(6, 6), 999]], act: [1], box: [-10, 105, 20, 240], dmg: 95, lv: 'mid', hs: 24, bs: 18, push: 4, launch: [3, 14], inv: [0, 8], dp: { vy: [12, 15], vx: [2, 3] }, special: 1, fx: 'rise' },
  nkKick: { ko: '사이클론 킥', cmd: 'qcb', btn: 'K', seq: [[F(4, 1), 5], [F(4, 3), 6], [F(5, 7), 16], [F(5, 8), 12]], act: [2], box: [10, 160, 90, 200], dmg: 26, hits: 3, every: 5, lv: 'mid', hs: 22, bs: 13, push: 2, launchLast: [3.5, 9], move: { segs: [1, 2], vx: [7, 9] }, special: 1, fx: 'spin' },
  nkHy: { ko: '초필살 퍼포린 노바', cmd: 'qcf2', btn: 'P', seq: [[F(4, 12), 12], [F(6, 11), 40], [F(6, 12), 16]], act: [1], box: [40, 760, 85, 185], dmg: 34, hits: 7, every: 5, lv: 'mid', hs: 26, bs: 14, push: 2, launchLast: [5, 11], hyper: 1, fx: 'beam' },
  nkRush: { ko: '초필살 킬러 러시', cmd: 'qcb2', btn: 'K', seq: [[F(4, 1), 12], [F(4, 3), 34], [F(5, 4), 14]], rush: 1, hyper: 1, dmg: 0, lv: 'mid', inv: [0, 14] },
  // ── 코로나 바이러스 ──
  cvProj: { ko: '스파이크 샷', cmd: 'qcf', btn: 'P', seq: [[F(4, 12), 8], [F(6, 10), 16], [F(6, 12), 10]], proj: { at: 1, kind: 'spike', v: [5.5, 8.5], dmg: 80 }, special: 1 },
  cvDP: { ko: '크라운 버스트', cmd: 'dp', btn: 'P', seq: [[F(4, 10), 4], [F(6, 9), 18], [F(6, 12), 14]], act: [1], box: [-60, 110, 120, 290], dmg: 92, lv: 'mid', hs: 24, bs: 16, push: 3, launch: [2.5, 13], inv: [0, 10], special: 1, fx: 'crown' },
  cvCharge: { ko: '숄더 차지', cmd: 'qcb', btn: 'K', seq: [[F(4, 1), 8], [F(4, 3), 6], [F(4, 4), 16], [F(4, 1), 12]], act: [2], box: [10, 120, 40, 200], dmg: 88, lv: 'mid', hs: 22, bs: 16, push: 9, launch: [5, 8], move: { segs: [1, 2], vx: [8, 10.5] }, special: 1, fx: 'charge' },
  cvGrab: { ko: '감염 잡기 (커맨드 잡기)', cmd: 'hcb', btn: 'P', seq: [[F(6, 1), 8], [F(6, 1), 16]], lv: 'throw', grabAt: 6, cmdGrab: 1, grabHit: 'cvGrabHit', special: 1 },
  cvGrabHit: { ko: '감염 잡기', seq: [[F(6, 2), 14], [F(6, 9), 10], [F(6, 3), 22]], dmg: 170, lv: 'throw', cg: 1 },
  cvHy: { ko: '초필살 사이토카인 스톰', cmd: 'qcf2', btn: 'P', seq: [[F(4, 12), 12], [F(6, 11), 40], [F(6, 12), 16]], act: [1], box: [-210, 230, 0, 260], dmg: 34, hits: 7, every: 5, lv: 'mid', hs: 26, bs: 14, push: 2, launchLast: [5, 11], hyper: 1, fx: 'vortex', move: { segs: [1], vx: [3, 3] } },
  // ── 세포독성 T세포 ──
  tcProj: { ko: '그랜자임 검기', cmd: 'qcf', btn: 'P', seq: [[F(5, 4), 6], [F(5, 2), 16], [F(5, 4), 10]], proj: { at: 1, kind: 'wave', v: [7, 10], dmg: 70 }, special: 1 },
  tcDP: { ko: '상승 베기', cmd: 'dp', btn: 'P', seq: [[F(4, 10), 3], [F(5, 3), 22], [F(6, 6), 999]], act: [1], box: [-10, 150, 20, 260], dmg: 98, lv: 'mid', hs: 24, bs: 18, push: 4, launch: [3, 14], inv: [0, 8], dp: { vy: [11.5, 14.5], vx: [2.5, 3.5] }, special: 1, fx: 'rise' },
  tcThrust: { ko: '돌진 찌르기', cmd: 'qcb', btn: 'K', seq: [[F(4, 1), 7], [F(4, 3), 8], [F(6, 11), 14], [F(6, 12), 12]], act: [2], box: [10, 200, 90, 180], dmg: 86, lv: 'mid', hs: 22, bs: 16, push: 9, launch: [5, 7], move: { segs: [1, 2], vx: [9, 11.5] }, special: 1, fx: 'charge' },
  tcOver: { ko: '낙인 내려베기 (중단)', cmd: 'hcb', btn: 'P', seq: [[F(6, 9), 14], [F(5, 2), 7], [F(5, 4), 14]], act: [1], box: [10, 190, 20, 250], dmg: 90, lv: 'over', hs: 24, bs: 15, push: 7, special: 1, move: { segs: [1], vx: [3, 4.5] }, sw: 1 },
  tcHy: { ko: '초필살 아폽토시스 참격', cmd: 'qcf2', btn: 'P', seq: [[F(4, 12), 12], [F(4, 3), 10], [F(5, 2), 26], [F(5, 4), 16]], act: [1, 2], box: [0, 220, 30, 230], dmg: 30, hits: 8, every: 4, lv: 'mid', hs: 26, bs: 14, push: 1, launchLast: [5, 12], hyper: 1, fx: 'slash', move: { segs: [1, 2], vx: [8, 8] } },
  tcRush: { ko: '초필살 킬러 T 러시', cmd: 'qcb2', btn: 'K', seq: [[F(4, 1), 12], [F(4, 3), 34], [F(5, 4), 14]], rush: 1, hyper: 1, dmg: 0, lv: 'mid', inv: [0, 14] },
  // ── 인플루엔자 ──
  flProj: { ko: '헤마글루티닌 표창', cmd: 'qcf', btn: 'P', seq: [[F(6, 1), 5], [F(6, 10), 12], [F(6, 12), 8]], proj: { at: 1, kind: 'star', v: [9, 12.5], dmg: 58 }, special: 1 },
  flDP: { ko: '회오리 차기', cmd: 'dp', btn: 'P', seq: [[F(4, 10), 3], [F(6, 9), 22], [F(6, 6), 999]], act: [1], box: [-20, 120, 40, 260], dmg: 88, lv: 'mid', hs: 24, bs: 16, push: 4, launch: [3, 14], inv: [0, 7], dp: { vy: [12.5, 15.5], vx: [2.5, 3.5] }, special: 1, fx: 'rise' },
  flKick: { ko: '질풍 날아차기', cmd: 'qcb', btn: 'K', seq: [[F(4, 1), 5], [F(4, 3), 5], [F(6, 7), 16], [F(6, 8), 11]], act: [2], box: [10, 150, 60, 190], dmg: 24, hits: 3, every: 5, lv: 'mid', hs: 20, bs: 12, push: 2, launchLast: [3.5, 9], move: { segs: [1, 2], vx: [9, 11] }, special: 1, fx: 'spin' },
  flTele: { ko: '분신 순간이동', cmd: 'hcb', btn: 'P', seq: [[F(4, 5), 7], [F(4, 6), 9], [F(6, 7), 12], [F(6, 8), 12]], act: [2], box: [0, 130, 60, 200], dmg: 60, lv: 'over', hs: 22, bs: 14, push: 6, tele: 1, inv: [0, 17], special: 1 },
  flHy: { ko: '초필살 판데믹 표창 난사', cmd: 'qcf2', btn: 'P', seq: [[F(4, 12), 12], [F(6, 10), 34], [F(6, 12), 14]], proj: { at: 1, kind: 'star', v: [11, 11], dmg: 42, count: 6, every: 5 }, hyper: 1 },
  flRush: { ko: '초필살 바이럴 러시', cmd: 'qcb2', btn: 'K', seq: [[F(4, 1), 10], [F(4, 3), 34], [F(5, 4), 14]], rush: 1, hyper: 1, dmg: 0, lv: 'mid', inv: [0, 14] },
  // ── 호중구 ──
  neProj: { ko: '호중구 그물 (NET)', cmd: 'qcf', btn: 'P', seq: [[F(6, 11), 8], [F(6, 10), 16], [F(6, 12), 10]], proj: { at: 1, kind: 'net', v: [4.5, 7], dmg: 76 }, special: 1 },
  neDP: { ko: '방패 올려치기', cmd: 'dp', btn: 'P', seq: [[F(4, 10), 3], [F(6, 9), 20], [F(6, 12), 14]], act: [1], box: [-30, 130, 60, 285], dmg: 92, lv: 'mid', hs: 24, bs: 16, push: 3, launch: [2.5, 13], inv: [0, 9], special: 1, fx: 'rise' },
  neBash: { ko: '방패 돌격', cmd: 'qcb', btn: 'K', seq: [[F(4, 1), 8], [F(4, 3), 6], [F(6, 10), 16], [F(6, 12), 12]], act: [2], box: [10, 135, 40, 240], dmg: 90, lv: 'mid', hs: 22, bs: 16, push: 10, launch: [5, 8], move: { segs: [1, 2], vx: [8.5, 11] }, special: 1, fx: 'charge' },
  neGrab: { ko: '탐식 잡기 (커맨드 잡기)', cmd: 'hcb', btn: 'P', seq: [[F(6, 1), 8], [F(6, 1), 16]], lv: 'throw', grabAt: 6, cmdGrab: 1, grabHit: 'neGrabHit', special: 1 },
  neGrabHit: { ko: '식세포 작용', seq: [[F(6, 2), 14], [F(6, 11), 10], [F(6, 3), 22]], dmg: 160, lv: 'throw', cg: 1 },
  neHy: { ko: '초필살 산화 폭발', cmd: 'qcf2', btn: 'P', seq: [[F(4, 12), 12], [F(6, 11), 40], [F(6, 12), 16]], act: [1], box: [-150, 230, 0, 280], dmg: 32, hits: 7, every: 5, lv: 'mid', hs: 26, bs: 14, push: 2, launchLast: [5, 11], hyper: 1, fx: 'vortex' },
  neRush: { ko: '초필살 방패 러시', cmd: 'qcb2', btn: 'K', seq: [[F(4, 1), 12], [F(4, 3), 34], [F(5, 4), 14]], rush: 1, hyper: 1, dmg: 0, lv: 'mid', inv: [0, 14] },
  // ── HIV ──
  hvProj: { ko: '역전사 단검', cmd: 'qcf', btn: 'P', seq: [[F(6, 9), 5], [F(6, 10), 12], [F(6, 12), 8]], proj: { at: 1, kind: 'dagger', v: [8.5, 12], dmg: 62 }, special: 1 },
  hvDP: { ko: '쌍검 회오리', cmd: 'dp', btn: 'P', seq: [[F(4, 10), 3], [F(6, 11), 22], [F(6, 6), 999]], act: [1], box: [-30, 120, 40, 260], dmg: 86, lv: 'mid', hs: 24, bs: 16, push: 4, launch: [3, 14], inv: [0, 7], dp: { vy: [12, 15], vx: [2.5, 3.5] }, special: 1, fx: 'rise' },
  hvDash: { ko: '그림자 질주 베기', cmd: 'qcb', btn: 'K', seq: [[F(4, 1), 5], [F(4, 3), 5], [F(6, 10), 16], [F(6, 12), 11]], act: [2], box: [10, 160, 60, 200], dmg: 26, hits: 3, every: 5, lv: 'mid', hs: 20, bs: 12, push: 2, launchLast: [3.5, 9], move: { segs: [1, 2], vx: [10, 12.5] }, special: 1, fx: 'charge' },
  hvLow: { ko: '잠복 하단 찌르기 (하단)', cmd: 'hcb', btn: 'P', seq: [[F(4, 10), 8], [F(5, 11), 8], [F(5, 12), 14]], act: [1], box: [20, 190, 0, 60], dmg: 80, lv: 'low', hs: 22, bs: 15, push: 6, launch: [2.5, 6], sweep: 1, move: { segs: [0, 1], vx: [7, 9] }, inv: [0, 6], stealth: 1, special: 1 },
  hvHy: { ko: '초필살 역전사 난도질', cmd: 'qcf2', btn: 'P', seq: [[F(4, 12), 12], [F(4, 3), 10], [F(6, 10), 26], [F(6, 11), 16]], act: [1, 2], box: [0, 180, 30, 230], dmg: 28, hits: 9, every: 4, lv: 'mid', hs: 26, bs: 14, push: 1, launchLast: [5, 12], hyper: 1, fx: 'slash', move: { segs: [1, 2], vx: [8.5, 8.5] } },
  hvRush: { ko: '초필살 잠복기 러시', cmd: 'qcb2', btn: 'K', seq: [[F(4, 1), 10], [F(4, 3), 34], [F(5, 4), 14]], rush: 1, hyper: 1, dmg: 0, lv: 'mid', inv: [0, 14] },
  cvRush: { ko: '초필살 팬데믹 러시', cmd: 'qcb2', btn: 'K', seq: [[F(4, 1), 12], [F(4, 3), 34], [F(5, 4), 14]], rush: 1, hyper: 1, dmg: 0, lv: 'mid', inv: [0, 14] }
};
for (const k in MV) { const m = MV[k]; m.id = k; m.st = []; let t = 0; for (const s of m.seq) { m.st.push(t); t += s[1]; } m.total = t; }
const CMDS = { nk: ['nkHy', 'nkRush', 'nkDP', 'nkProj', 'nkKick'], cv: ['cvHy', 'cvRush', 'cvGrab', 'cvDP', 'cvProj', 'cvCharge'], tc: ['tcHy', 'tcRush', 'tcOver', 'tcDP', 'tcProj', 'tcThrust'], fl: ['flHy', 'flRush', 'flTele', 'flDP', 'flProj', 'flKick'], ne: ['neHy', 'neRush', 'neGrab', 'neDP', 'neProj', 'neBash'], hv: ['hvHy', 'hvRush', 'hvLow', 'hvDP', 'hvProj', 'hvDash'] };
const CMD_TXT = { qcf: '↓ →', dp: '→ ↓', qcb: '↓ ←', hcb: '↓ ↓', qcf2: '↓ → ↓ →', qcb2: '↓ ← ↓ ←' };
const RUSH_SEQ = [[F(5, 1), 6, 'A'], [F(5, 2), 7, 'C'], [F(5, 5), 6, 'B'], [F(5, 7), 8, 'D'], [F(5, 1), 5, 'A'], [F(5, 2), 6, 'C'], [F(5, 3), 18, 'U']];

const ANIM = {
  idle: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((f) => F(1, f)), walk: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((f) => F(2, f)),
  runStart: F(4, 1), run: [F(4, 2), F(4, 3), F(4, 4)],
  guard: F(4, 9), crouch: F(4, 10), cguard: F(4, 11),
  jumpSq: F(6, 8), rise: F(6, 5), apex: F(6, 6), land: F(6, 8),
  hitL: F(3, 1), hitH: [F(3, 2), F(3, 3)], hitRec: F(3, 4), airHit: F(3, 5), falling: F(3, 6), bounce: F(3, 7), down: F(3, 8),
  wake: [[F(3, 9), 8], [F(3, 10), 8], [F(3, 11), 6], [F(3, 12), 4]], win: [F(6, 9), F(6, 12)]
};

/* ───────── 이미지 ───────── */
const IMG = {}, ALT = {}; for (const c of ['nk', 'cv', 'tc', 'fl', 'ne', 'hv']) { IMG[c] = []; ALT[c] = []; }
function loadImages(base, done, prog) {
  const list = []; for (const c of Object.keys(A)) A[c].pages.forEach((p, i) => list.push([c, i, p[0]]));
  let n = 0;
  list.forEach(([c, i, fn]) => {
    const im = new Image(); im.decoding = 'async';
    im.onload = () => { IMG[c][i] = im; n++; prog(n / list.length); if (n === list.length) done(); };
    im.onerror = () => { prog(-1, fn); };
    im.src = base + fn;
  });
}
function makeAlt(c) {
  if (ALT[c].length) return;
  IMG[c].forEach((im, i) => {
    const cv = document.createElement('canvas'); cv.width = im.width; cv.height = im.height;
    const x = cv.getContext('2d'); x.drawImage(im, 0, 0);
    try {
      const d = x.getImageData(0, 0, cv.width, cv.height), p = d.data;
      for (let j = 0; j < p.length; j += 4) { const r = p[j], g = p[j + 1], b = p[j + 2]; if (c === 'cv') { p[j] = g; p[j + 1] = b * .9; p[j + 2] = r; } else if (c === 'nk') { p[j] = b; p[j + 1] = g * .82; p[j + 2] = r * .7; } else if (c === 'tc') { p[j] = b; p[j + 1] = r * .8; p[j + 2] = g * .7; } else if (c === 'ne') { p[j] = g; p[j + 1] = g * .82; p[j + 2] = b * .45; } else if (c === 'hv') { p[j] = b; p[j + 1] = g; p[j + 2] = r; } else { p[j] = b; p[j + 1] = r * .9; p[j + 2] = g; } }
      x.putImageData(d, 0, 0);
    } catch (e) { /* 파일로 직접 열면 픽셀을 못 읽음 → 원래 색 */ }
    ALT[c][i] = cv;
  });
}

/* ───────── 소리 ───────── */
const SND = { ctx: null, on: true, vol: .5 };
function actx() { if (!SND.ctx) { try { SND.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { SND.on = false; } } if (SND.ctx && SND.ctx.state === 'suspended') SND.ctx.resume(); return SND.ctx; }
function tone(f0, f1, dur, type, vol, delay) {
  if (!SND.on) return; const c = actx(); if (!c) return; const t = c.currentTime + (delay || 0);
  const o = c.createOscillator(), g = c.createGain(); o.type = type || 'square';
  o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
  g.gain.setValueAtTime((vol || .3) * SND.vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur);
  o.connect(g).connect(c.destination); o.start(t); o.stop(t + dur + .02);
}
let NOISE = null;
function noise(dur, vol, hp, delay) {
  if (!SND.on) return; const c = actx(); if (!c) return; const t = c.currentTime + (delay || 0);
  if (!NOISE) { NOISE = c.createBuffer(1, c.sampleRate * .6, c.sampleRate); const d = NOISE.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = rnd() * 2 - 1; }
  const s = c.createBufferSource(); s.buffer = NOISE; const f = c.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = hp || 800;
  const g = c.createGain(); g.gain.setValueAtTime((vol || .3) * SND.vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur);
  s.connect(f).connect(g).connect(c.destination); s.start(t); s.stop(t + dur + .02);
}
const sfx = {
  whiff: () => noise(.08, .12, 2500),
  hitL: () => { noise(.08, .35, 900); tone(220, 90, .08, 'square', .18); },
  hitH: () => { noise(.16, .5, 500); tone(160, 45, .18, 'sawtooth', .28); },
  block: () => { tone(1400, 900, .05, 'square', .12); noise(.05, .15, 3000); },
  jump: () => tone(300, 520, .1, 'triangle', .12),
  land: () => noise(.06, .12, 400),
  throw: () => { tone(120, 50, .25, 'sawtooth', .3); noise(.25, .3, 300); },
  special: () => { tone(500, 1200, .18, 'sawtooth', .16); noise(.2, .18, 1500); },
  shot: () => { tone(900, 300, .14, 'square', .14); },
  flash: () => { tone(200, 1600, .5, 'sawtooth', .22); tone(300, 2400, .5, 'square', .1, .05); },
  max: () => { tone(150, 900, .4, 'sawtooth', .25); noise(.4, .2, 600); },
  ko: () => { tone(400, 60, 1.1, 'sawtooth', .35); noise(.8, .3, 200); },
  round: () => { tone(660, 660, .12, 'square', .18); tone(880, 880, .2, 'square', .18, .14); },
  go: () => { tone(523, 523, .1, 'square', .2); tone(784, 784, .1, 'square', .2, .1); tone(1046, 1046, .3, 'square', .2, .2); },
  turn: () => tone(500, 700, .04, 'triangle', .06),
  cmd: () => tone(1200, 1800, .07, 'square', .08),
  sel: () => tone(700, 1000, .06, 'square', .12), ok: () => { tone(600, 600, .07, 'square', .15); tone(900, 900, .12, 'square', .15, .07); }
};

/* ───────── 입력 ───────── */
const KEYMAP = {
  p1: { u: ['KeyW'], d: ['KeyS'], l: ['KeyA'], r: ['KeyD'], A: ['KeyJ'], B: ['KeyK'], C: ['KeyU'], D: ['KeyI'], ev: ['KeyH'], sp: ['KeyL'], hy: ['KeyO'] },
  p2: { u: ['ArrowUp'], d: ['ArrowDown'], l: ['ArrowLeft'], r: ['ArrowRight'], A: ['Numpad1', 'Comma'], B: ['Numpad2', 'Period'], C: ['Numpad4', 'Semicolon'], D: ['Numpad5', 'Slash'], ev: ['Numpad3', 'Quote'], sp: ['Numpad6', 'BracketRight'], hy: ['Numpad9', 'BracketLeft'] }
};
const keys = {}, keyHit = {}, touchHit = {};
addEventListener('keydown', (e) => {
  if (e.target && /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return;
  if (!keys[e.code]) keyHit[e.code] = true; keys[e.code] = true;
  if (game && game.running && /^(Arrow|Space)/.test(e.code)) e.preventDefault();
  if (e.code === 'Escape' || e.code === 'KeyP') { if (game && game.running) togglePause(); }
  if (e.code === 'F2') { if (game && game.mode === 'train') { e.preventDefault(); resetPositions(); } }
});
addEventListener('keyup', (e) => { keys[e.code] = false; });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
const touch = { u: 0, d: 0, l: 0, r: 0, A: 0, B: 0, C: 0, D: 0, ev: 0, sp: 0, hy: 0 };
function readPad(i) {
  const o = {}; const pads = navigator.getGamepads ? navigator.getGamepads() : []; const p = pads && pads[i]; if (!p) return o;
  const b = (n) => p.buttons[n] && p.buttons[n].pressed; const ax = p.axes || [];
  o.l = b(14) || ax[0] < -.45; o.r = b(15) || ax[0] > .45; o.u = b(12) || ax[1] < -.5; o.d = b(13) || ax[1] > .5;
  o.A = b(2); o.B = b(0); o.C = b(3); o.D = b(1); o.ev = b(4); o.sp = b(5); o.hy = b(7) || b(6);
  return o;
}
function readInput(side) {
  const m = KEYMAP[side], o = {};
  for (const k in m) o[k] = m[k].some((c) => keys[c] || keyHit[c]);
  for (const k in m) for (const c of m[k]) keyHit[c] = false;
  const pd = readPad(side === 'p1' ? 0 : 1); for (const k in pd) o[k] = o[k] || pd[k];
  if (side === 'p1') for (const k in touch) { o[k] = o[k] || !!touch[k] || !!touchHit[k]; touchHit[k] = false; }
  if (!game.opt.easy) { o.sp = false; o.hy = false; }
  return o;
}
const BTN = ['A', 'B', 'C', 'D', 'ev', 'sp', 'hy'];

/* ───────── 화면 ───────── */
const cvs = $('#game'), ctx = cvs.getContext('2d');
let DPR = 1;
function resize() {
  const vw = innerWidth, vh = innerHeight; DPR = Math.min(2, devicePixelRatio || 1);
  const s = Math.min(vw / W, vh / H);
  const cw = Math.round(W * s), ch = Math.round(H * s);
  cvs.style.width = cw + 'px'; cvs.style.height = ch + 'px';
  cvs.width = Math.round(cw * DPR); cvs.height = Math.round(ch * DPR);
  const rs = document.documentElement.style; rs.setProperty('--cs', s.toFixed(4)); rs.setProperty('--ctop', ((vh - ch) / 2).toFixed(1) + 'px');
  document.body.classList.toggle('portrait', vh > vw * 1.05);
  const vc = $('#viewCanvas'); if (vc) { const r = vc.getBoundingClientRect(); vc.width = Math.round(r.width * DPR); vc.height = Math.round(r.height * DPR); }
}
addEventListener('resize', resize);

/* ───────── 스프라이트 ───────── */
const tmp = document.createElement('canvas'); tmp.width = tmp.height = 420; const tctx = tmp.getContext('2d');
function frameImg(c, alt, page) { return (alt && ALT[c][page]) || IMG[c][page]; }
// fr = [쪽, sx, sy, w, h, dx, dy] (dx, dy: 발바닥 기준 왼쪽 위)
function drawFrame(g, c, idx, x, y, face, o) {
  o = o || {}; const fr = A[c].f[idx]; if (!fr) return; const im = frameImg(c, o.alt, fr[0]); if (!im) return;
  const sc = o.scale || 1, sx = o.sx != null ? o.sx : face;
  g.save(); g.translate(x, y); if (o.rot) g.rotate(o.rot * face); g.scale(sx * sc, sc);
  if (o.alpha != null) g.globalAlpha = o.alpha;
  if (o.comp) g.globalCompositeOperation = o.comp;
  if (o.tint) {
    tctx.clearRect(0, 0, 420, 420); tctx.globalCompositeOperation = 'source-over';
    tctx.drawImage(im, fr[1], fr[2], fr[3], fr[4], 0, 0, fr[3], fr[4]);
    tctx.globalCompositeOperation = 'source-atop'; tctx.fillStyle = o.tint; tctx.globalAlpha = o.tintA || .8; tctx.fillRect(0, 0, fr[3], fr[4]); tctx.globalAlpha = 1;
    g.drawImage(tmp, 0, 0, fr[3], fr[4], fr[5], fr[6], fr[3], fr[4]);
  } else g.drawImage(im, fr[1], fr[2], fr[3], fr[4], fr[5], fr[6], fr[3], fr[4]);
  g.restore();
}

/* ───────── 파이터 ───────── */
function Fighter(side, c, alt) {
  const ch = CH[c];
  return {
    side, c, ch, alt, x: 0, y: 0, vx: 0, vy: 0, face: side === 'p1' ? 1 : -1, turnT: 0,
    hp: ch.hp, hpShow: ch.hp, power: 0, maxT: 0, st: 'idle', t: 0, mv: null, mt: 0, hitDone: 0, hitCount: 0, nextHit: 0,
    stun: 0, slide: 0, freeze: 0, flash: 0, juggle: 0, inv: 0, hist: [], buf: {}, prev: {}, inp: {}, tapF: -99, tapB: -99, lastDir: 5,
    airAtk: 0, combo: 0, comboDmg: 0, wins: 0, cancelOk: 0, crouching: 0, afterimg: [], grabbed: null, holder: null, heavyHit: 0,
    label: '', dummy: false, ai: null, cpuLv: 2, rushI: -1
  };
}
let game = null;
const fx = [], shots = [], floatTxt = [];
function opp(f) { return f === game.p1 ? game.p2 : game.p1; }
function dirOf(f, i) {
  const h = (f.face > 0 ? i.r : i.l) ? 1 : (f.face > 0 ? i.l : i.r) ? -1 : 0;
  const v = i.u ? 1 : i.d ? -1 : 0; return 5 + h + v * 3;
}
// 방향 기록에서 커맨드 찾기: 방향 2개만 순서대로 누르면 됨 (사이에 대각선 등이 끼어도 괜찮음)
// 각 칸은 허용 방향 목록. 찾으면 마지막 방향이 들어온 위치(클수록 최근)를, 못 찾으면 -1을 돌려줌
function motionEnd(hist, seq, win) {
  let k = seq.length - 1, end = -1;
  for (let i = hist.length - 1; i >= Math.max(0, hist.length - win) && k >= 0; i--) if (seq[k].indexOf(hist[i]) >= 0) { if (end < 0) end = i; k--; }
  return k < 0 ? end : -1;
}
function ddEnd(hist, win) { // ↓ 떼었다가 다시 ↓
  let i = hist.length - 1; const lo = Math.max(0, hist.length - win);
  while (i >= lo && hist[i] > 3) i--; if (i < lo) return -1; const end = i;
  while (i >= lo && hist[i] <= 3) i--; if (i < lo) return -1;
  while (i >= lo && hist[i] > 3) i--; return i >= lo ? end : -1;
}
const MOTION = {
  qcf2: (h) => motionEnd(h, [[2, 1, 3], [6], [2, 1, 3], [6]], 40),
  qcb2: (h) => motionEnd(h, [[2, 1, 3], [4], [2, 1, 3], [4]], 40),
  hcb: (h) => ddEnd(h, 20),
  dp: (h) => motionEnd(h, [[6], [2, 3]], 12),
  qcf: (h) => motionEnd(h, [[2, 1, 3], [6]], 16),
  qcb: (h) => motionEnd(h, [[2, 1, 3], [4]], 16)
};

function setState(f, st) { f.st = st; f.t = 0; }
function seg(f) { const m = f.mv; let i = 0; while (i < m.seq.length - 1 && f.mt >= m.st[i + 1]) i++; return i; }
function gain(f, v) { if (game.opt.infPower && game.mode === 'train') { f.power = 300; return; } f.power = clamp(f.power + v, 0, 300); }
function powerOk(f) { return f.power >= 100 || (game.mode === 'train' && game.opt.infPower); }
function startMove(f, id, heavy) {
  const m = MV[id];
  f.mv = m; f.mt = 0; f.hitDone = 0; f.hitCount = 0; f.nextHit = 0; f.cancelOk = 0; f.st = 'move'; f.t = 0; f.shot = 0; f.heavyV = heavy ? 1 : 0; f.grabTried = 0; f.rushI = -1;
  f.label = m.ko; game.lastMove[f.side] = m.ko;
  if (!m.air) f.vx = 0;
  if (id === 'bstep') { f.vx = -5.2 * f.face; f.vy = 4; f.y = .1; }
  if (m.hyper) { f.power -= 100; gain(f, 0); game.superT = 34; game.superBy = f; sfx.flash(); game.superName = m.ko.replace('초필살 ', ''); }
  else if (m.special) { sfx.special(); gain(f, 4); }
  else if (id === 'max') { f.power -= 100; gain(f, 0); f.maxT = 600; sfx.max(); addFx('ring', f.x, 110, { col: f.ch.col, life: 30, r: 40 }); }
  else if (id === 'gc') { f.power -= 100; gain(f, 0); sfx.max(); }
  else if (m.box) sfx.whiff();
  if (m.cmd && game.mode === 'train' && f.side === 'p1') game.cmdShow = { txt: CMD_TXT[m.cmd] + ' + ' + (m.btn === 'P' ? 'A/C' : 'B/D'), name: m.ko, t: 90 };
  if (m.special || m.hyper) sfx.cmd();
}
function actionable(f) { return f.st === 'idle' || f.st === 'walk' || f.st === 'crouch' || f.st === 'run' || f.st === 'guardIdle' || (f.st === 'land' && f.t > 3); }
function pressed(f, b) { return f.buf[b] > 0; }
function consume(f, ...bs) { for (const b of bs) f.buf[b] = 0; }
function throwable(o) { return o.y <= 0 && o.inv <= 0 && (o.st === 'idle' || o.st === 'walk' || o.st === 'crouch' || o.st === 'guardIdle' || o.st === 'run' || o.st === 'land' || o.st === 'block' && o.stun <= 2 || (o.st === 'move' && o.mv && !o.mv.inv && seg(o) === 0)); }
function thrRange(f, o) { return f.ch.hw + o.ch.hw + 30; }

function trySpecials(f) {
  const P = pressed(f, 'A') || pressed(f, 'C'), K = pressed(f, 'B') || pressed(f, 'D');
  if (game.opt.easy) {
    if (pressed(f, 'hy') && powerOk(f)) { consume(f, 'hy'); startMove(f, CMDS[f.c][0], true); return true; }
    if (pressed(f, 'sp')) {
      consume(f, 'sp'); const d = f.lastDir;
      const ids = CMDS[f.c].filter((id) => !MV[id].hyper);
      // 쉬운 조작: 방향에 따라 다른 필살기 (중립=장풍, ↓=대공, ←=돌진, →=잡기/돌진)
      const pickBy = (fn) => ids.find((id) => fn(MV[id]));
      const id = d <= 3 ? pickBy((m) => m.cmd === 'dp') : (d === 4 || d === 7) ? pickBy((m) => m.cmd === 'qcb') : (d === 6 || d === 9) ? (pickBy((m) => m.cmd === 'hcb') || pickBy((m) => m.cmd === 'qcb')) : pickBy((m) => m.proj);
      startMove(f, id || ids[0], true); return true;
    }
  }
  if (!P && !K) return false;
  // 가장 최근에 끝난 커맨드를 고름 (같으면 목록 앞쪽 = 초필살 우선)
  let best = null, bestEnd = -1;
  for (const id of CMDS[f.c]) {
    const m = MV[id]; const btnOk = m.btn === 'P' ? P : K; if (!btnOk) continue;
    if (m.hyper && !powerOk(f)) continue;
    const e = MOTION[m.cmd](f.hist);
    if (e > bestEnd) { bestEnd = e; best = id; }
  }
  if (!best) return false;
  const m = MV[best]; const heavy = m.btn === 'P' ? pressed(f, 'C') : pressed(f, 'D');
  consume(f, 'A', 'B', 'C', 'D'); f.hist.length = 0;
  startMove(f, best, heavy); return true;
}
function tryActions(f, o, d, inCancel) {
  const dist = Math.abs(o.x - f.x), down = d <= 3, fwd = d === 6 || d === 3 || d === 9, back = d === 4 || d === 1 || d === 7;
  if (trySpecials(f)) return true;
  if (inCancel) {
    if (f.mv && f.mv.chain && (pressed(f, 'A') || pressed(f, 'B'))) { const id = pressed(f, 'A') ? 'A' : 'B'; consume(f, 'A', 'B'); startMove(f, id); return true; }
    return false;
  }
  if (pressed(f, 'ev') || (pressed(f, 'A') && pressed(f, 'B'))) { consume(f, 'ev', 'A', 'B'); startMove(f, 'roll'); f.rollDir = back ? -1 : 1; return true; }
  if (pressed(f, 'C') && pressed(f, 'D') && powerOk(f)) { consume(f, 'C', 'D'); startMove(f, 'max'); return true; }
  if ((pressed(f, 'C') || pressed(f, 'D')) && (fwd || back) && !down && dist < thrRange(f, o) && throwable(o)) { consume(f, 'C', 'D'); startMove(f, 'grab'); f.grabBack = back; return true; }
  if (pressed(f, 'A') && fwd && !down) { consume(f, 'A'); startMove(f, 'fA'); return true; }
  if (pressed(f, 'C')) { consume(f, 'C'); startMove(f, down ? 'dC' : 'C'); return true; }
  if (pressed(f, 'D')) { consume(f, 'D'); startMove(f, down ? 'dD' : 'D'); return true; }
  if (pressed(f, 'A')) { consume(f, 'A'); startMove(f, 'A'); return true; }
  if (pressed(f, 'B')) { consume(f, 'B'); startMove(f, 'B'); return true; }
  return false;
}
// 상대 쪽을 보도록 좌우 반전 (반전 연출 6틱)
function faceOpp(f, o) { if (Math.abs(o.x - f.x) < 2) return; const w = o.x >= f.x ? 1 : -1; if (w !== f.face) { f.face = w; f.turnT = 6; f.hist.length = 0; if (f.side === 'p1' || game.mode === 'versus') sfx.turn(); } }

function updateFighter(f) {
  const o = opp(f);
  if (f.freeze > 0) { f.freeze--; return; }
  if (f.flash > 0) f.flash--;
  if (f.inv > 0) f.inv--;
  if (f.maxT > 0) f.maxT--;
  if (f.turnT > 0) f.turnT--;
  f.t++;
  const i = f.inp;
  for (const b of BTN) { if (i[b] && !f.prev[b]) f.buf[b] = 6; else if (f.buf[b] > 0) f.buf[b]--; }
  f.prev = Object.assign({}, i);
  const d = dirOf(f, i);
  f.hist.push(d); if (f.hist.length > 60) f.hist.shift();
  let dashF = false, dashB = false;
  if (d === 6 && f.lastDir !== 6) { if (game.tick - f.tapF < 13) dashF = true; f.tapF = game.tick; }
  if (d === 4 && f.lastDir !== 4) { if (game.tick - f.tapB < 13) dashB = true; f.tapB = game.tick; }
  if (d <= 3) { f.tapF = f.tapB = -99; } // ↓를 거치면 대시가 아니라 커맨드 (↓→↓→ 등)
  f.lastDir = d;

  switch (f.st) {
    case 'idle': case 'walk': case 'crouch': case 'guardIdle': case 'run': {
      if (f.st !== 'run') faceOpp(f, o);
      if (tryActions(f, o, d, false)) break;
      if (d >= 7) { const run = f.st === 'run'; setState(f, 'jumpSq'); f.jdir = d === 9 ? (run ? 1.4 : 1) : d === 7 ? -1 : 0; break; }
      if (dashB && f.st !== 'run') { startMove(f, 'bstep'); break; }
      if (f.st === 'run') { if ((d === 6 || d === 3) && (o.x - f.x) * f.face > 0) { f.vx = f.ch.run * f.face; break; } setState(f, 'idle'); f.vx = 0; break; }
      if (dashF) { setState(f, 'run'); f.vx = f.ch.run * f.face; addFx('dust', f.x - 30 * f.face, 0, { life: 14 }); break; }
      if (d <= 3) { f.cg = d === 1 && incoming(f, o) ? 1 : 0; if (f.st !== 'crouch') setState(f, 'crouch'); f.vx = 0; break; }
      if (d === 6) { if (f.st !== 'walk') setState(f, 'walk'); f.vx = f.ch.walk * f.face; f.walkDir = 1; break; }
      if (d === 4) {
        if (incoming(f, o)) { if (f.st !== 'guardIdle') setState(f, 'guardIdle'); f.vx = 0; break; }
        if (f.st !== 'walk') setState(f, 'walk'); f.vx = -f.ch.back * f.face; f.walkDir = -1; break;
      }
      if (f.st !== 'idle') setState(f, 'idle'); f.vx = 0;
      break;
    }
    case 'jumpSq':
      f.vx = 0;
      if (f.t >= 4) { f.st = 'air'; f.t = 0; f.vy = f.ch.jv; f.y = .1; f.vx = f.ch.jx * f.jdir * f.face; f.airAtk = 0; sfx.jump(); }
      break;
    case 'air':
      if (!f.airAtk && (pressed(f, 'A') || pressed(f, 'B') || pressed(f, 'C') || pressed(f, 'D'))) {
        const hv = pressed(f, 'C') || pressed(f, 'D'); consume(f, 'A', 'B', 'C', 'D'); f.airAtk = 1;
        const vx = f.vx, vy = f.vy; startMove(f, 'jA'); f.vx = vx; f.vy = vy; f.jHeavy = hv;
      }
      break;
    case 'land':
      f.vx = 0; if (f.t === 1) faceOpp(f, o);
      if (f.t >= 6) setState(f, 'idle'); else if (f.t > 3) tryActions(f, o, d, false);
      break;
    case 'move': updateMove(f, o, d); break;
    case 'hit': case 'block':
      f.stun--; if (f.slide) { f.x -= f.slide * (o.x >= f.x ? 1 : -1); f.slide *= .82; if (Math.abs(f.slide) < .2) f.slide = 0; }
      if (f.stun <= 0) { setState(f, d <= 3 ? 'crouch' : 'idle'); f.slide = 0; faceOpp(f, o); }
      break;
    case 'fall':
      if (f.y <= 0 && f.vy <= 0 && f.t > 2) { f.y = 0; f.vy = 0; f.vx *= .3; setState(f, 'bounce'); sfx.land(); addFx('dust', f.x, 0, { life: 18, big: 1 }); game.shake = Math.max(game.shake, 6); }
      break;
    case 'bounce': f.vx *= .8; if (f.t >= 8) { f.vx = 0; setState(f, f.hp <= 0 ? 'ko' : 'down'); } break;
    case 'down': if (f.t >= 30) { setState(f, 'wake'); f.inv = 30; } break;
    case 'wake': if (f.t >= 26) { setState(f, 'idle'); f.juggle = 0; faceOpp(f, o); } break;
  }

  // 물리
  const airborne = f.st === 'air' || (f.st === 'move' && f.y > 0) || f.st === 'fall' || (f.st === 'hit' && f.y > 0);
  if (airborne) {
    f.vy -= f.st === 'fall' ? .62 : .72; f.y += f.vy; f.x += f.vx;
    if (f.y <= 0) {
      f.y = 0;
      if (f.st === 'air' || (f.st === 'move' && f.mv && (f.mv.air || f.mv.id === 'bstep' || f.mv.dp))) { setState(f, 'land'); f.mv = null; f.vx = 0; f.vy = 0; sfx.land(); }
      else if (f.st === 'hit') { f.vy = 0; f.vx = 0; }
    }
  } else if (f.st !== 'held') f.x += f.vx;
  if (f.st === 'move' && f.mv && !f.mv.air && !f.mv.move && !f.mv.dp && f.mv.id !== 'bstep' && f.mv.id !== 'roll' && !f.mv.rush) f.vx *= .7;
}
function incoming(f, o) {
  if (o.st === 'move' && o.mv && (o.mv.box || o.mv.proj || o.mv.hyper || o.mv.rush) && Math.abs(o.x - f.x) < 340) return true;
  return shots.some((s) => s.owner === o && Math.abs(s.x - f.x) < 300);
}

function updateMove(f, o, d) {
  const m = f.mv; f.mt++;
  const si = seg(f);
  if (m.inv) f.inv = (f.mt >= m.inv[0] && f.mt <= m.inv[1]) ? 2 : 0;
  if (m.id === 'roll') f.vx = (f.rollDir || 1) * f.face * (f.mt < 20 ? 8.2 : 1.5);
  if (m.id === 'bstep' && f.y <= 0 && f.mt > 4) f.vx *= .6;
  if (m.move) { if (m.move.segs.indexOf(si) >= 0) f.vx = m.move.vx[f.heavyV] * f.face; else f.vx *= .6; }
  if (m.dp && si === 1 && f.mt === m.st[1]) { f.vy = m.dp.vy[f.heavyV]; f.vx = m.dp.vx[f.heavyV] * f.face; f.y = .1; }
  if (m.proj && si === m.proj.at) {
    const pc = m.proj.count || 1, t = f.mt - m.st[si];
    if (f.shot < pc && t >= f.shot * (m.proj.every || 1)) { f.shot++; fireShot(f, m.proj, pc > 1 ? (f.shot % 3 - 1) * 26 : 0); }
  }
  if (m.tele && si === 1 && f.mt === m.st[1]) {
    // 상대 뒤로 순간이동 (자리 바뀜)
    const side = o.x >= f.x ? 1 : -1; addFx('ring', f.x, 110, { col: f.ch.col, life: 16, r: 30 });
    f.x = clamp(o.x + side * (f.ch.hw + o.ch.hw + 34), game.camL + 40, game.camR - 40);
    if (Math.abs(f.x - o.x) < f.ch.hw + o.ch.hw) f.x = o.x - side * (f.ch.hw + o.ch.hw + 34);
    f.face = o.x >= f.x ? 1 : -1; f.turnT = 0; f.y = 40; f.vy = 4; f.vx = 0; addFx('ring', f.x, 110, { col: f.ch.col, life: 16, r: 30 });
  }
  if (m.fx && (si === 1 || (m.fx === 'slash' && si === 2))) specialFx(f, m);
  if (m.sw && si === 1 && f.mt === m.st[1]) addFx('swipe', f.x, 0, { owner: f, life: 9, kind: m.sw, box: m.box });
  if (m.lv === 'throw' && m.grabAt && !f.grabTried && f.mt >= m.grabAt) {
    f.grabTried = 1;
    const range = m.cmdGrab ? thrRange(f, o) + 22 : thrRange(f, o) + 6;
    if (Math.abs(o.x - f.x) < range && (m.cmdGrab ? (o.y <= 0 && o.inv <= 0 && o.st !== 'down' && o.st !== 'wake' && o.st !== 'bounce' && o.st !== 'ko') : throwable(o))) { doThrow(f, o, m.cmdGrab ? 'cmd' : f.grabBack); return; }
  }
  if (m.id === 'thF' || m.id === 'thB' || m.cg) updateThrow(f, o, si);
  if (m.rush) { if (updateRush(f, o, si)) return; }
  if (m.cancel && f.cancelOk && f.mt < m.total - 1) { if (tryActions(f, o, d, true)) return; }
  if (m.air) return; // 착지할 때 끝남
  if (m.dp && si === 2) return; // 떨어지는 중
  if (f.mt >= m.total) { f.mv = null; if (f.y > 0) { f.st = 'air'; f.airAtk = 1; } else { setState(f, d <= 3 ? 'crouch' : 'idle'); faceOpp(f, o); } }
}

/* 러시 초필살: 돌진해서 닿으면 연속기 */
function updateRush(f, o, si) {
  if (f.rushI === -2) return false;
  if (f.rushI < 0) {
    if (si === 1) {
      f.vx = 10.5 * f.face; if (game.tick % 2 === 0) addFx('dust', f.x - 20 * f.face, 0, { life: 10 });
      const near = Math.abs(o.x - f.x) < f.ch.hw + o.ch.hw + 40 && Math.abs(o.y - f.y) < 120 && o.inv <= 0 && o.st !== 'down' && o.st !== 'wake' && o.st !== 'ko' && o.st !== 'bounce';
      if (near) {
        const blocked = wantsBlock(o, o.x >= f.x ? 1 : -1) && o.y <= 0 && (o.st === 'idle' || o.st === 'walk' || o.st === 'guardIdle' || o.st === 'crouch' || o.st === 'block');
        if (blocked) { resolveHit(f, o, { dmg: 40, lv: 'mid', hs: 20, bs: 22, push: 12, special: 1 }, o.x - 30 * f.face, 120); f.vx = 0; f.rushI = -2; f.mt = f.mv.st[2]; return true; }
        f.rushI = 0; f.rushT = 0; f.vx = 0; o.st = 'hit'; o.stun = 999; o.vx = 0; o.vy = 0; o.y = 0; o.slide = 0; o.mv = null; resetCombo(f);
      }
    } else if (si === 2) f.vx *= .7;
    return false;
  }
  // 연속기 진행
  f.rushT++; f.mt = f.mv.st[1] + 2; f.inv = 2;
  const cur = RUSH_SEQ[f.rushI];
  o.x = f.x + f.face * (f.ch.hw + o.ch.hw + 26); o.stun = 999; o.st = 'hit'; o.heavyHit = 1;
  if (f.rushT === 2) {
    const last = f.rushI === RUSH_SEQ.length - 1;
    const dmg = Math.round((last ? 90 : 38) * f.ch.dmg * (f.maxT > 0 ? 1.25 : 1));
    f.combo++; f.comboDmg += dmg;
    if (last) { o.stun = 0; applyDamage(f, o, dmg, { launch: [4.5, 14], heavy: 1 }, o.x - 20 * f.face, 150, f.face); f.freeze = o.freeze = 10; game.shake = 12; }
    else { o.hp = Math.max(1, o.hp - dmg); o.flash = 6; addFx('spark', o.x - 20 * f.face, cur[2] === 'B' ? 90 : 150, { big: cur[2] === 'D' || cur[2] === 'C', col: f.ch.col }); floatTxt.push({ x: o.x, y: 230, txt: String(dmg), t: 0, col: f.ch.col2 }); (cur[2] === 'C' || cur[2] === 'D') ? sfx.hitH() : sfx.hitL(); f.freeze = o.freeze = 4; game.shake = 4; }
  }
  if (f.rushT >= cur[1]) {
    f.rushI++; f.rushT = 0;
    if (f.rushI >= RUSH_SEQ.length) { f.rushI = -2; f.mt = f.mv.st[2]; }
  }
  return true;
}

/* 잡기 */
function doThrow(f, o, kind) {
  const id = kind === 'cmd' ? (f.mv && f.mv.grabHit || 'cvGrabHit') : kind ? 'thB' : 'thF';
  startMove(f, id); o.st = 'held'; o.holder = f; o.t = 0; o.vx = o.vy = 0; o.mv = null; f.grabbed = o; sfx.throw();
  resetCombo(f);
}
function updateThrow(f, o, si) {
  if (!f.grabbed) return;
  const id = f.mv.id, reach = f.ch.hw + o.ch.hw + 4;
  if (id === 'thF') { o.x = f.x + reach * f.face; o.y = si === 0 ? 40 : 10; }
  else if (id === 'thB') { const k = clamp(f.mt / f.mv.total, 0, 1); o.x = f.x + f.face * reach * Math.cos(k * Math.PI); o.y = Math.sin(k * Math.PI) * 120; }
  else { o.x = f.x + reach * f.face; o.y = si === 0 ? 60 : si === 1 ? 150 : 0; if (si === 1 && f.mt === f.mv.st[1]) { addFx('ring', f.x, 120, { col: f.ch.col, life: 18, r: 30 }); sfx.special(); } }
  const lastSeg = f.mv.seq.length - 1;
  if (si === lastSeg && f.mt >= f.mv.st[lastSeg] + 4 && !f.hitDone) {
    f.hitDone = 1; const dmg = Math.round(f.mv.dmg * f.ch.dmg * (f.maxT > 0 ? 1.25 : 1));
    o.st = 'hit'; o.holder = null; f.grabbed = null; o.y = Math.max(o.y, 1);
    let dir = f.face;
    if (id === 'thB') { o.x = f.x - reach * f.face; dir = -f.face; }
    applyDamage(f, o, dmg, { launch: [id === 'thB' ? 4 : 2.5, f.mv.cg ? 9 : 7], heavy: 1 }, o.x, 40, dir);
    f.combo = 1; f.comboDmg = dmg;
    game.shake = 12; addFx('spark', o.x, 40, { big: 1, col: '#fff' });
  }
}

/* 발사체 */
function fireShot(f, p, dy) {
  sfx.shot();
  shots.push({ owner: f, kind: p.kind, x: f.x + 95 * f.face, y: 140 + (dy || 0), vx: p.v[f.heavyV] * f.face, life: 220, r: p.kind === 'blade' ? 30 : p.kind === 'wave' ? 34 : p.kind === 'star' ? 18 : p.kind === 'net' ? 36 : p.kind === 'dagger' ? 20 : 26, dmg: Math.round(p.dmg * f.ch.dmg), t: 0 });
}
function updateShots() {
  for (let i = shots.length - 1; i >= 0; i--) {
    const s = shots[i]; if (!s) continue; s.t++; s.x += s.vx; s.life--;
    if (s.t % 2 === 0) addFx('trail', s.x - s.vx * 2, s.y, { life: 12, col: s.owner.ch.col });
    for (let j = shots.length - 1; j >= 0; j--) { const q = shots[j]; if (q !== s && q.owner !== s.owner && q.life > 0 && Math.abs(q.x - s.x) < 40) { addFx('spark', (q.x + s.x) / 2, s.y, { big: 1 }); s.life = 0; q.life = 0; } }
    const o = opp(s.owner);
    if (s.life > 0 && hurtTest(o, s.x - s.r, s.x + s.r, s.y - s.r * 1.2, s.y + s.r * 1.2)) {
      resolveHit(s.owner, o, { dmg: s.dmg, lv: 'mid', hs: 22, bs: 16, push: 6, special: 1, heavy: 1 }, s.x, s.y, true, s.vx > 0 ? 1 : -1);
      s.life = 0;
    }
  }
  for (let i = shots.length - 1; i >= 0; i--) { const s = shots[i]; if (s.life <= 0 || s.x < game.camL - 120 || s.x > game.camR + 120) shots.splice(i, 1); }
}
function specialFx(f, m) {
  const t = f.mt - m.st[1];
  if (m.fx === 'beam' && t % 3 === 0) addFx('beam', f.x + 50 * f.face, 135, { life: 8, face: f.face, col: f.ch.col });
  if (m.fx === 'vortex' && t % 4 === 0) addFx('vortex', f.x, 0, { life: 26, col: f.ch.col, owner: f });
  if (m.fx === 'rise' && t % 2 === 0) addFx('arc', f.x + 30 * f.face, f.y + 120, { life: 12, col: f.ch.col, face: f.face, up: 1 });
  if (m.fx === 'spin' && t % 3 === 0) addFx('arc', f.x + 50 * f.face, f.y + 140, { life: 10, col: f.ch.col, face: f.face });
  if (m.fx === 'crown' && t % 3 === 0) addFx('crown', f.x, 230, { life: 16, col: f.ch.col, owner: f });
  if (m.fx === 'slash' && t % 3 === 0) addFx('arc', f.x + 90 * f.face, f.y + 100 + (t % 9) * 10, { life: 10, col: f.ch.col, face: f.face });
  if (m.fx === 'charge' && t % 2 === 0) addFx('trail', f.x + 40 * f.face, 120, { life: 14, col: f.ch.col, big: 1 });
}

/* 판정 상자 */
function hurtBoxes(f) {
  if (f.st === 'down' || f.st === 'ko' || f.st === 'held' || f.st === 'bounce') return [];
  if (f.st === 'fall') return f.juggle < 3 ? [[f.x - 60, f.x + 60, f.y + 10, f.y + 90]] : [];
  const hw = f.ch.hw;
  if (f.st === 'move' && f.mv && f.mv.id === 'roll') return [[f.x - hw, f.x + hw, 0, 90]];
  const crouch = f.st === 'crouch' || ((f.st === 'block' || f.st === 'hit') && f.crouching) || (f.st === 'move' && f.mv && f.mv.id === 'dD');
  if (crouch) return [[f.x - hw - 4, f.x + hw + 4, 0, 130]];
  return [[f.x - hw, f.x + hw, f.y, f.y + (f.y > 0 ? 165 : 200)]];
}
function hurtTest(o, x0, x1, y0, y1) { if (o.inv > 0) return false; return hurtBoxes(o).some((b) => x0 < b[1] && x1 > b[0] && y0 < b[3] && y1 > b[2]); }
function moveHitbox(f) {
  const m = f.mv; if (!m || !m.box || !m.act) return null;
  const si = seg(f); if (m.act.indexOf(si) < 0) return null;
  if (m.actMax && f.mt - m.st[si] > m.actMax) return null;
  const rx = m.reach === 'P' && f.ch.reachP ? f.ch.reachP : 1;
  let x0 = f.x + m.box[0] * f.face, x1 = f.x + m.box[1] * rx * f.face; if (x0 > x1) { const t = x0; x0 = x1; x1 = t; }
  return [x0, x1, f.y + m.box[2], f.y + m.box[3]];
}
function checkHits(f) {
  if (f.st !== 'move' || !f.mv) return;
  const m = f.mv, o = opp(f), hb = moveHitbox(f); if (!hb) return;
  if (m.hits) { if (f.hitCount >= m.hits || f.mt < f.nextHit) return; } else if (f.hitDone) return;
  if (!hurtTest(o, hb[0], hb[1], hb[2], hb[3])) return;
  const last = m.hits && f.hitCount === m.hits - 1;
  const spec = Object.assign({}, m, { dmg: Math.round(m.dmg * f.ch.dmg * (m.air && f.jHeavy ? 1.25 : 1) * (m.special && f.heavyV ? 1.1 : 1)) });
  if (m.hits) { spec.launch = last ? m.launchLast : null; if (last) spec.push = 8; spec.chip = 1; }
  const cx = (Math.max(hb[0], o.x - o.ch.hw) + Math.min(hb[1], o.x + o.ch.hw)) / 2, cy = clamp((hb[2] + hb[3]) / 2, o.y + 20, o.y + 180);
  resolveHit(f, o, spec, cx, cy, false, o.x >= f.x ? 1 : -1);
  f.hitDone = 1; f.hitCount++; f.nextHit = f.mt + (m.every || 4); f.cancelOk = 1;
}

/* 맞음 / 막음 */
function wantsBlock(o, from) {
  if (o.dummy && game.mode === 'train') {
    const g = game.opt.guard;
    if (g === 'all') return 'auto';
    if (g === 'after' && o.wasHitT > 0) return 'auto';
    return null;
  }
  const i = o.inp; const backHeld = from > 0 ? i.r : i.l;   // 공격이 오는 반대쪽을 누르고 있어야 막음
  if (!backHeld) return null;
  return i.d ? 'low' : 'high';
}
function resolveHit(f, o, spec, cx, cy, isShot, fromDir) {
  fromDir = fromDir || (o.x >= f.x ? 1 : -1);
  const canAct = o.y <= 0 && (o.st === 'idle' || o.st === 'walk' || o.st === 'crouch' || o.st === 'guardIdle' || o.st === 'block' || o.st === 'land');
  const bl = canAct ? wantsBlock(o, fromDir) : null;
  let blocked = false, crouchB = false;
  if (bl) {
    if (bl === 'auto') { blocked = true; crouchB = spec.lv === 'low' || (spec.lv !== 'over' && o.st === 'crouch'); }
    else if (bl === 'low') { blocked = spec.lv !== 'over'; crouchB = true; }
    else { blocked = spec.lv !== 'low'; crouchB = false; }
  }
  const mult = f.maxT > 0 ? 1.25 : 1;
  if (blocked) {
    o.st = 'block'; o.t = 0; o.stun = spec.bs || 12; o.crouching = crouchB; o.slide = (spec.push || 5) * .9; o.flash = 0; o.mv = null;
    const nf = fromDir > 0 ? -1 : 1; if (nf !== o.face) { o.face = nf; o.turnT = 0; } // 막는 쪽은 공격 방향을 봄
    const chip = spec.special || spec.chip || spec.hyper ? Math.max(1, Math.round(spec.dmg * .12 * mult)) : 0;
    if (chip) o.hp = Math.max(1, o.hp - chip);
    f.freeze = o.freeze = isShot ? 4 : 7; sfx.block();
    addFx('guard', cx, cy, { col: '#9fe8ff', life: 12, face: -fromDir });
    gain(f, 1); gain(o, 2);
    if (!isShot && (o.x <= game.camL + 50 || o.x >= game.camR - 50)) f.x -= 3 * fromDir;
    game.lastHit = { side: f.side, blocked: true, dmg: chip, label: f.label };
    o.gcReady = 14;
    return;
  }
  if (f.combo === 0 || !comboAlive(o)) resetCombo(f);
  f.combo++;
  const scale = Math.max(.35, 1 - .1 * (f.combo - 1));
  let dmg = Math.max(1, Math.round(spec.dmg * mult * scale));
  if (spec.nokill && o.hp - dmg <= 0) dmg = Math.max(0, o.hp - 1);
  f.comboDmg += dmg;
  applyDamage(f, o, dmg, spec, cx, cy, fromDir);
  f.freeze = o.freeze = isShot ? 6 : spec.heavy ? 11 : 7;
  gain(f, spec.special ? 4 : 3);
  game.lastHit = { side: f.side, blocked: false, dmg, label: f.label };
  o.wasHitT = 50;
}
function comboAlive(o) { return o.st === 'hit' || o.st === 'fall' || o.st === 'held' || o.st === 'bounce'; }
function resetCombo(f) { f.combo = 0; f.comboDmg = 0; }
function applyDamage(f, o, dmg, spec, cx, cy, fromDir) {
  o.hp = Math.max(0, o.hp - dmg); o.flash = 6; gain(o, 3);
  const air = o.y > 0 || o.st === 'fall';
  const heavy = spec.heavy || dmg >= 60;
  heavy ? sfx.hitH() : sfx.hitL();
  if (cx != null) addFx('spark', cx, cy, { big: heavy, col: f.ch.col });
  if (heavy) game.shake = Math.max(game.shake, 7);
  floatTxt.push({ x: o.x, y: o.y + 225, txt: String(dmg), t: 0, col: f.ch.col2 });
  o.mv = null; o.grabTried = 0; o.face = fromDir > 0 ? -1 : 1; o.turnT = 0;
  if (o.hp <= 0) { o.st = 'fall'; o.t = 0; o.vy = 8; o.vx = 4.5 * fromDir; o.y = Math.max(o.y, 1); o.juggle = 9; return; }
  if (spec.launch || air) {
    const L = spec.launch || [2.5, 6.5];
    o.st = 'fall'; o.t = 0; o.vx = L[0] * fromDir / o.ch.weight; o.vy = L[1]; o.y = Math.max(o.y, 1); o.juggle = (o.juggle || 0) + 1;
    if (o.juggle > 3) o.vy = Math.min(o.vy, 3);
    return;
  }
  o.st = 'hit'; o.t = 0; o.stun = spec.hs || 16; o.slide = spec.push || 5; o.heavyHit = heavy ? 1 : 0;
  o.crouching = o.inp && o.inp.d && o.y <= 0;
  if (o.x <= game.camL + 50 || o.x >= game.camR - 50) f.x -= (spec.push || 5) * 2.2 * fromDir;
}

/* 이펙트 */
function addFx(type, x, y, o) { fx.push(Object.assign({ type, x, y, t: 0, life: 16 }, o || {})); }
function updateFx() {
  for (let i = fx.length - 1; i >= 0; i--) { const e = fx[i]; e.t++; if (e.t >= e.life) fx.splice(i, 1); }
  for (let i = floatTxt.length - 1; i >= 0; i--) { const e = floatTxt[i]; e.t++; e.y += 1.2; if (e.t > 40) floatTxt.splice(i, 1); }
}

/* ───────── 컴퓨터 ─────────
   컴퓨터도 사람처럼 방향 순서를 실제로 입력해서 필살기를 쓴다 */
const CPU_MOT = { qcf: [2, 6], dp: [6, 2], qcb: [2, 4], hcb: [2, 5, 2], qcf2: [2, 6, 2, 6], qcb2: [2, 4, 2, 4] };
function relDirInput(f, d) { const i = {}; const h = (d - 1) % 3 - 1, v = Math.floor((d - 1) / 3) - 1; if (v > 0) i.u = 1; if (v < 0) i.d = 1; if (h) { const right = h * f.face > 0; i[right ? 'r' : 'l'] = 1; } return i; }
function cpuInput(f) {
  const o = opp(f); const lv = f.cpuLv || 2;
  const ai = f.ai || (f.ai = { plan: 'idle', t: 0, react: 0, q: [] });
  if (ai.q.length) { if (actionable(f) || f.st === 'move' || f.st === 'jumpSq' || f.st === 'land') return ai.q.shift(); ai.q.length = 0; }
  const i = {};
  const dist = Math.abs(o.x - f.x), fw = o.x >= f.x ? 'r' : 'l', bk = fw === 'r' ? 'l' : 'r';
  const doCmd = (id) => { if (!id) return; const m = MV[id]; const seq = CPU_MOT[m.cmd]; const btn = m.btn === 'P' ? (rnd() < .5 ? 'C' : 'A') : (rnd() < .5 ? 'D' : 'B'); for (const d of seq) { ai.q.push(relDirInput(f, d)); ai.q.push(relDirInput(f, d)); } const last = relDirInput(f, seq[seq.length - 1]); last[btn] = 1; ai.q.push(last); ai.q.push({}); };
  const specials = CMDS[f.c].filter((id) => !MV[id].hyper);
  const pick = (pred) => { const c = specials.filter((id) => pred(MV[id])); return c.length ? c[rnd() * c.length | 0] : undefined; }; // 조건에 맞는 기술 중 무작위
  ai.t--;
  const threat = incoming(f, o) && !(o.st === 'move' && o.mv && o.mv.id === 'roll');
  if (threat && ai.react <= 0) ai.react = [0, 16, 9, 4][lv] + (rnd() * 6 | 0);
  if (threat && ai.react > 0) { ai.react--; if (ai.react === 0 && rnd() < [0, .35, .65, .88][lv]) { ai.plan = 'guard'; ai.t = 18; ai.low = o.mv && o.mv.lv === 'low'; } }
  if (actionable(f) && o.st === 'air' && o.vy > 0 && dist < 230 && rnd() < [0, .03, .08, .16][lv]) { const dp = pick((m) => m.cmd === 'dp'); if (dp && rnd() < .6) doCmd(dp); else { i.d = 1; i.C = 1; } return ai.q.length ? ai.q.shift() : i; }
  if (f.st === 'move' && f.cancelOk && f.mv && f.mv.cancel && rnd() < [0, .1, .35, .7][lv]) {
    const hy = CMDS[f.c].find((id) => MV[id].hyper && MV[id].cmd === 'qcf2');
    if (powerOk(f) && rnd() < .25) doCmd(hy); else doCmd(pick((m) => m.proj || m.move) || specials[0]);
    return ai.q.shift();
  }
  if (!actionable(f)) { if (ai.plan === 'guard') { i[bk] = 1; if (ai.low) i.d = 1; } return i; }
  if (ai.t <= 0) {
    const r = rnd();
    if (dist > 420) ai.plan = r < .4 ? 'fwd' : r < .55 ? 'run' : r < .78 ? 'proj' : r < .88 ? 'jumpIn' : 'idle';
    else if (dist > 220) ai.plan = r < .25 ? 'fwd' : r < .4 ? 'poke' : r < .5 ? 'jumpIn' : r < .68 ? 'proj' : r < .78 ? 'rushSp' : r < .86 ? 'back' : 'run';
    else if (dist > 110) ai.plan = r < .3 ? 'poke' : r < .44 ? 'sweep' : r < .56 ? 'fwd' : r < .68 ? 'rushSp' : r < .76 ? 'overhead' : r < .86 ? 'guard' : 'back';
    else ai.plan = r < .28 ? 'combo' : r < .44 ? 'throw' : r < .54 ? 'cmdgrab' : r < .64 ? 'sweep' : r < .72 ? 'backstep' : r < .82 ? 'guard' : r < .9 ? 'roll' : 'poke';
    if (powerOk(f) && dist < 320 && rnd() < .05 * lv) ai.plan = 'hyper';
    ai.t = 10 + (rnd() * 30 | 0); ai.step = 0;
  }
  ai.step = (ai.step || 0) + 1;
  switch (ai.plan) {
    case 'fwd': i[fw] = 1; break;
    case 'back': i[bk] = 1; break;
    case 'run': if (ai.step === 1 || ai.step >= 3) i[fw] = 1; break;
    case 'guard': i[bk] = 1; if (ai.low || (o.mv && o.mv.lv === 'low')) i.d = 1; break;
    case 'jumpIn': if (ai.step < 3) { i.u = 1; i[fw] = 1; } else if (f.st === 'air' && f.vy < 2 && dist < 170) i[rnd() < .5 ? 'D' : 'B'] = 1; break;
    case 'poke': if (ai.step === 1) i[rnd() < .5 ? 'D' : rnd() < .5 ? 'B' : 'C'] = 1; break;
    case 'sweep': if (ai.step === 1) { i.d = 1; i.D = 1; } else if (ai.step < 4) i.d = 1; break;
    case 'overhead': if (ai.step === 1) { i[fw] = 1; i.A = 1; } break;
    case 'throw': if (dist < thrRange(f, o)) { i[fw] = 1; if (ai.step % 2 === 0) i.C = 1; } else i[fw] = 1; break;
    case 'cmdgrab': { const g = pick((m) => m.cmd === 'hcb'); if (g && ai.step === 1) doCmd(g); else if (!g) ai.plan = 'throw'; break; }
    case 'combo': { const seq = ['A', '', '', '', '', 'A', '', '', '', '', '', 'C']; const k = seq[ai.step - 1]; if (k) i[k] = 1; if (ai.step > 13) ai.t = 0; break; }
    case 'proj': if (ai.step === 1) doCmd(pick((m) => m.proj)); break;
    case 'rushSp': if (ai.step === 1) doCmd(pick((m) => m.move)); break;
    case 'hyper': if (ai.step === 1) { const hs = CMDS[f.c].filter((id) => MV[id].hyper); doCmd(hs[rnd() * hs.length | 0]); } break;
    case 'backstep': if (ai.step === 1 || ai.step === 3) i[bk] = 1; break;
    case 'roll': if (ai.step === 1) i.ev = 1; break;
  }
  if (ai.q.length) return ai.q.shift();
  return i;
}
function dummyInput(f) {
  const o = opp(f), i = {}, mode = game.opt.dummy;
  if (mode === 'crouch') i.d = 1;
  else if (mode === 'jump') { if (f.st === 'idle' || f.st === 'land') i.u = 1; }
  else if (mode === 'cpu') return cpuInput(f);
  else if (mode === 'record' && game.rec.play) { const r = game.rec.data[game.rec.i++ % Math.max(1, game.rec.data.length)] || {}; return Object.assign({}, r, { l: r.r, r: r.l }); }
  if (game.opt.guard === 'all' || (game.opt.guard === 'after' && f.wasHitT > 0)) { if (o.mv && o.mv.lv === 'low' && o.st === 'move') i.d = 1; }
  if (f.wasHitT > 0) f.wasHitT--;
  return i;
}

/* ───────── 경기 흐름 ───────── */
function newGame(opt) {
  const mirror = opt.p1 === opt.p2;
  if (mirror) makeAlt(opt.p2);
  game = {
    mode: opt.mode, opt: Object.assign({ dummy: 'stand', guard: 'none', infPower: true, regen: true, boxes: false, frameInfo: true, cpuLv: 2, easy: false }, opt),
    p1: Fighter('p1', opt.p1, false), p2: Fighter('p2', opt.p2, mirror), tick: 0, running: true, paused: false, round: 1, roundT: 60 * 60, phase: 'intro', phaseT: 0,
    camX: STAGE_W / 2, camL: 0, camR: W, shake: 0, superT: 0, superBy: null, lastMove: {}, lastHit: null, inputLog: [], adv: null, rec: { on: false, play: false, data: [], i: 0 }, slow: 0, cmdShow: null
  };
  game.p2.cpuLv = game.p1.cpuLv = game.opt.cpuLv;
  game.p2.dummy = opt.mode === 'train';
  if (opt.mode === 'train') { game.phase = 'fight'; game.p1.power = game.p2.power = 300; }
  fx.length = 0; shots.length = 0; floatTxt.length = 0;
  resetPositions();
  document.body.classList.toggle('tbOpen', opt.mode === 'train' && !isTouch);
  document.body.classList.toggle('easy', !!game.opt.easy);
  showScreen('play'); updateTrainUI();
  if (opt.mode !== 'train') { banner('ROUND 1', '라운드 1', 80); sfx.round(); }
}
function resetPositions(swap) {
  if (!game) return;
  for (const f of [game.p1, game.p2]) {
    let side = f.side === 'p1' ? -1 : 1; if (swap) side = -side;
    Object.assign(f, { x: STAGE_W / 2 + side * 170, y: 0, vx: 0, vy: 0, face: -side, turnT: 0, st: 'idle', t: 0, mv: null, stun: 0, slide: 0, freeze: 0, juggle: 0, inv: 0, combo: 0, comboDmg: 0, grabbed: null, holder: null, maxT: 0, hist: [], ai: null, afterimg: [] });
    f.hp = f.ch.hp; f.hpShow = f.hp;
    if (game.mode === 'train') f.power = 300;
  }
  shots.length = 0; game.camX = STAGE_W / 2; game.roundT = 60 * 60;
}
let bannerT = 0;
function banner(big, small, t) { const b = $('#banner'); b.innerHTML = '<b>' + big + '</b>' + (small ? '<small>' + small + '</small>' : ''); b.classList.remove('hidden'); b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); bannerT = t || 70; }

function step() {
  const g = game; if (!g || !g.running || g.paused) return;
  g.tick++;
  if (bannerT > 0 && --bannerT === 0) $('#banner').classList.add('hidden');
  if (g.cmdShow && --g.cmdShow.t <= 0) g.cmdShow = null;
  const p1 = g.p1, p2 = g.p2, fighting = g.phase === 'fight';
  p1.inp = fighting ? (g.mode === 'watch' ? cpuInput(p1) : readInput('p1')) : {};
  if (g.mode === 'versus') p2.inp = fighting ? readInput('p2') : {};
  else if (g.mode === 'cpu' || g.mode === 'watch') p2.inp = fighting ? cpuInput(p2) : {};
  else p2.inp = fighting ? dummyInput(p2) : {};
  if (g.mode === 'train' && g.rec.on) { g.rec.data.push(Object.assign({}, p1.inp)); if (g.rec.data.length > 600) g.rec.data.shift(); }
  logInput(p1);
  if (g.phase === 'intro') { g.phaseT++; if (g.phaseT === 80) { banner('FIGHT!', '시작!', 50); sfx.go(); } if (g.phaseT >= 100) { g.phase = 'fight'; g.phaseT = 0; } }
  if (g.superT > 0) { g.superT--; updateFx(); return; }
  if (g.slow > 0) { g.slow--; if (g.tick % 3) return; }
  updateFighter(p1); updateFighter(p2);
  pushApart(p1, p2);
  checkHits(p1); checkHits(p2);
  updateShots(); updateFx();
  for (const f of [p1, p2]) {
    if (f.gcReady > 0) { f.gcReady--; if (f.st === 'block' && pressed(f, 'C') && pressed(f, 'D') && powerOk(f)) { consume(f, 'C', 'D'); startMove(f, 'gc'); f.gcReady = 0; } }
  }
  const mid = (p1.x + p2.x) / 2; g.camX += (clamp(mid, W / 2, STAGE_W - W / 2) - g.camX) * .2;
  g.camL = g.camX - W / 2; g.camR = g.camX + W / 2;
  for (const f of [p1, p2]) f.x = clamp(f.x, Math.max(36, g.camL + 30), Math.min(STAGE_W - 36, g.camR - 30));
  if (g.shake > 0) { g.shake *= .85; if (g.shake < .4) g.shake = 0; }
  for (const f of [p1, p2]) { if (f.hpShow > f.hp) f.hpShow = Math.max(f.hp, f.hpShow - (comboAlive(f) ? 0 : 6)); else f.hpShow = f.hp; }
  for (const f of [p1, p2]) { const o = opp(f); if (f.combo && !comboAlive(o) && o.st !== 'held' && !(f.mv && f.mv.rush && f.rushI >= 0)) { if (f.combo >= 2) showCombo(f); g.lastCombo = { side: f.side, n: f.combo, dmg: f.comboDmg }; resetCombo(f); } }
  measureAdv();
  if (g.mode === 'train') {
    for (const f of [p1, p2]) {
      const idle = f.st !== 'hit' && f.st !== 'fall' && f.st !== 'down' && f.st !== 'bounce' && f.st !== 'block' && f.combo === 0 && opp(f).combo === 0;
      if (g.opt.regen && idle) { if (!f.regenWait) f.regenWait = 60; if (--f.regenWait <= 0) f.hp = Math.min(f.ch.hp, f.hp + 25); } else f.regenWait = 60;
      if (f.st === 'ko') { setState(f, 'wake'); f.hp = f.ch.hp; }
      if (g.opt.infPower) f.power = 300;
    }
    return;
  }
  if (g.phase === 'fight') {
    if (g.tick % 60 === 0) g.roundT -= 60;
    if (p1.hp <= 0 || p2.hp <= 0 || g.roundT <= 0) {
      g.phase = 'ko'; g.phaseT = 0;
      if (g.roundT <= 0 && p1.hp > 0 && p2.hp > 0) banner('TIME UP', '시간 종료', 90);
      else { banner('K.O.', '', 100); sfx.ko(); g.slow = 50; }
    }
  } else if (g.phase === 'ko') {
    g.phaseT++;
    if (g.phaseT === 120) {
      const r1 = p1.hp / p1.ch.hp, r2 = p2.hp / p2.ch.hp;
      const w = r1 > r2 ? p1 : r2 > r1 ? p2 : null;
      if (w) { w.wins++; if (w.st !== 'move') setState(w, 'win'); }
      banner(w ? (w.side === 'p1' ? '1P' : g.mode === 'cpu' ? 'CPU' : '2P') + ' WIN' : 'DRAW', w ? w.ch.name + ' 승리' : '무승부', 110);
    }
    if (g.phaseT === 240) {
      if (p1.wins >= 2 || p2.wins >= 2 || g.round >= 5) return endMatch();
      g.round++; resetPositions(); g.phase = 'intro'; g.phaseT = 0; banner(g.round === 5 ? 'FINAL ROUND' : 'ROUND ' + g.round, '라운드 ' + g.round, 80); sfx.round();
    }
  }
}
// 몸끼리 밀어내기: 한쪽이 높이 떠 있으면 넘어갈 수 있다 (자리 바꾸기)
function pushApart(a, b) {
  if (a.st === 'held' || b.st === 'held') return;
  const thru = (f) => (f.st === 'move' && f.mv && f.mv.id === 'roll') || f.st === 'down' || f.st === 'bounce' || f.st === 'ko';
  if (thru(a) || thru(b)) return;
  if ((a.y > 55 || b.y > 55) && Math.abs(a.y - b.y) > 50) return;
  const dx = b.x - a.x, minD = a.ch.hw + b.ch.hw;
  if (Math.abs(dx) < minD) {
    let dir = dx > 0 ? 1 : dx < 0 ? -1 : 0;
    if (!dir) dir = a.face > 0 ? 1 : -1;
    const push = (minD - Math.abs(dx)) / 2;
    a.x -= push * dir; b.x += push * dir;
  }
}
function measureAdv() {
  const g = game, p1 = g.p1, p2 = g.p2;
  const busy = (f) => !(actionable(f) || f.st === 'air' || f.st === 'jumpSq');
  if (!g.advM) g.advM = { on: false };
  const M = g.advM;
  if (!M.on && (p2.st === 'hit' || p2.st === 'block') && p1.st === 'move') { M.on = true; M.a = null; M.b = null; M.t = 0; M.blocked = p2.st === 'block'; }
  if (M.on) {
    M.t++;
    if (M.a == null && !busy(p1)) M.a = M.t;
    if (M.b == null && !busy(p2)) M.b = M.t;
    if (M.a != null && M.b != null) { g.adv = { v: M.b - M.a, blocked: M.blocked }; M.on = false; }
    if (M.t > 180) M.on = false;
  }
}
function showCombo(f) {
  const el = $('#combo' + (f.side === 'p1' ? 1 : 2)); el.innerHTML = '<b>' + f.combo + '</b> HITS<small>' + f.comboDmg + ' 피해</small>';
  el.classList.remove('show'); void el.offsetWidth; el.classList.add('show');
}
function endMatch() {
  const g = game; g.running = false;
  const w = g.p1.wins > g.p2.wins ? g.p1 : g.p2.wins > g.p1.wins ? g.p2 : null;
  $('#resTitle').textContent = w ? (w.side === 'p1' ? '1P 승리!' : g.mode === 'cpu' ? '컴퓨터 승리' : '2P 승리!') : '무승부';
  $('#resSub').textContent = (w ? w.ch.name + ' · ' : '') + g.p1.wins + ' : ' + g.p2.wins;
  showScreen('result');
}
function logInput(f) {
  const i = f.inp; const d = dirOf(f, i); const bs = BTN.filter((b) => i[b] && !(f.logPrev || {})[b]);
  f.logPrev = Object.assign({}, i);
  const L = game.inputLog, last = L[L.length - 1];
  if (last && last.d === d && !bs.length) return;
  L.push({ d, b: bs, t: game.tick }); if (L.length > 14) L.shift();
}

/* ───────── 그리기 ───────── */
const bgCells = []; for (let i = 0; i < 40; i++) bgCells.push({ x: rnd() * STAGE_W * 1.4, y: rnd() * 330 + 30, r: 6 + rnd() * 18, s: .2 + rnd() * .5, z: .2 + rnd() * .5, ph: rnd() * 6 });
function drawStage(g2, camX, t) {
  const grd = g2.createLinearGradient(0, 0, 0, H); grd.addColorStop(0, '#1a0623'); grd.addColorStop(.55, '#4a0d2e'); grd.addColorStop(1, '#1b0712');
  g2.fillStyle = grd; g2.fillRect(0, 0, W, H);
  for (let layer = 0; layer < 3; layer++) {
    const par = .15 + layer * .2, ox = -camX * par;
    g2.fillStyle = ['rgba(120,20,60,.35)', 'rgba(160,30,70,.35)', 'rgba(90,10,40,.6)'][layer];
    g2.beginPath(); g2.moveTo(0, H);
    for (let x = -40; x <= W + 40; x += 20) { const wx = x - ox; const y = 300 + layer * 38 + Math.sin(wx * .006 + layer) * 26 + Math.sin(wx * .017 + t * .01) * 8; g2.lineTo(x, y); }
    g2.lineTo(W, H); g2.closePath(); g2.fill();
  }
  for (const c of bgCells) {
    const x = ((c.x - camX * c.z + t * c.s) % (W + 80) + W + 80) % (W + 80) - 40, y = c.y + Math.sin(t * .02 + c.ph) * 8;
    g2.save(); g2.translate(x, y); g2.scale(1, .55 + .1 * Math.sin(t * .03 + c.ph)); g2.globalAlpha = .25 + c.z * .5;
    g2.fillStyle = '#c21d45'; g2.beginPath(); g2.arc(0, 0, c.r, 0, 7); g2.fill();
    g2.fillStyle = '#7d0f2c'; g2.beginPath(); g2.arc(0, 0, c.r * .45, 0, 7); g2.fill(); g2.restore();
  }
  const fy = GROUND;
  const fg = g2.createLinearGradient(0, fy - 6, 0, H); fg.addColorStop(0, '#5b1838'); fg.addColorStop(.25, '#3b0f26'); fg.addColorStop(1, '#14050c');
  g2.fillStyle = fg; g2.fillRect(0, fy - 4, W, H - fy + 4);
  g2.strokeStyle = 'rgba(255,120,170,.18)'; g2.lineWidth = 1;
  for (let k = -20; k <= 20; k++) { const bx = k * 120 - camX % 120; g2.beginPath(); g2.moveTo(W / 2 + bx * .5, fy); g2.lineTo(W / 2 + bx * 1.8, H); g2.stroke(); }
  for (let r = 0; r < 4; r++) { const y = fy + 8 + r * r * 7; g2.beginPath(); g2.moveTo(0, y); g2.lineTo(W, y); g2.stroke(); }
  g2.fillStyle = 'rgba(255,150,190,.35)'; g2.fillRect(0, fy - 4, W, 2);
}
function drawShadow(g2, f, sx) {
  const k = clamp(1 - f.y / 300, .3, 1), wide = f.st === 'down' || f.st === 'ko' || f.st === 'bounce' ? 1.8 : 1;
  g2.fillStyle = 'rgba(0,0,0,' + (.38 * k) + ')'; g2.beginPath(); g2.ellipse(sx, GROUND + 2, 58 * k * wide, 10 * k, 0, 0, 7); g2.fill();
}
function fighterFrame(f) {
  const t = f.t;
  switch (f.st) {
    case 'idle': return ANIM.idle[(game.tick / 5 | 0) % 12];
    case 'walk': { const n = ((t / 4) | 0) % 12; return ANIM.walk[f.walkDir < 0 ? 11 - n : n]; }
    case 'run': return t < 4 ? ANIM.runStart : ANIM.run[((t / 4) | 0) % 3];
    case 'crouch': return f.cg ? ANIM.cguard : ANIM.crouch;
    case 'guardIdle': return ANIM.guard;
    case 'block': return f.crouching ? ANIM.cguard : ANIM.guard;
    case 'jumpSq': return ANIM.jumpSq;
    case 'air': return f.vy > 3 ? ANIM.rise : ANIM.apex;
    case 'land': return ANIM.land;
    case 'move': { const m = f.mv; if (!m) return ANIM.idle[0]; if (m.rush && f.rushI >= 0) return RUSH_SEQ[f.rushI][0]; return m.seq[seg(f)][0]; }
    case 'hit': if (f.stun > 200) return ANIM.hitH[(game.tick / 4 | 0) % 2]; if (f.stun <= 4) return ANIM.hitRec; return f.crouching ? ANIM.cguard : f.heavyHit ? ANIM.hitH[t < 5 ? 0 : 1] : ANIM.hitL;
    case 'fall': return f.vy > 0 ? ANIM.airHit : ANIM.falling;
    case 'bounce': return ANIM.bounce;
    case 'held': return ANIM.hitH[1];
    case 'down': case 'ko': return ANIM.down;
    case 'wake': { let acc = 0; for (const [fr, d] of ANIM.wake) { acc += d; if (t < acc) return fr; } return ANIM.wake[3][0]; }
    case 'win': return ANIM.win[((t / 30) | 0) % 2];
  }
  return ANIM.idle[0];
}
function drawFighter(g2, f) {
  const sx = f.x - game.camL, sy = GROUND - f.y;
  const idx = fighterFrame(f);
  let ox = 0;
  if (f.freeze > 0 && (f.st === 'hit' || f.st === 'fall')) ox += (game.tick % 2 ? 3 : -3);
  // 좌우 반전 연출: 6틱 동안 가로 크기가 반대 방향에서 지금 방향으로 바뀜
  const turnK = f.turnT > 0 ? 1 - 2 * (f.turnT / 6) : 1;
  const kk = Math.abs(turnK) < .15 ? .15 * (turnK < 0 ? -1 : 1) : turnK;
  const o = { alt: f.alt, sx: f.face * kk };
  const trail = f.st === 'run' || (f.st === 'move' && f.mv && (f.mv.id === 'roll' || f.mv.id === 'bstep' || f.mv.special || f.mv.hyper)) || f.maxT > 0;
  if (trail && game.tick % 3 === 0) f.afterimg.push({ x: f.x, y: f.y, idx, face: f.face, t: 0 });
  for (let k = f.afterimg.length - 1; k >= 0; k--) { const a = f.afterimg[k]; a.t++; if (a.t > 12) { f.afterimg.splice(k, 1); continue; } drawFrame(g2, f.c, a.idx, a.x - game.camL, GROUND - a.y, a.face, { alt: f.alt, alpha: .35 * (1 - a.t / 12), tint: f.ch.col, tintA: .9, comp: 'lighter' }); }
  if (f.maxT > 0) { const p = .5 + .5 * Math.sin(game.tick * .3); g2.save(); g2.globalCompositeOperation = 'lighter'; const rg = g2.createRadialGradient(sx, sy - 100, 10, sx, sy - 100, 150); rg.addColorStop(0, hexA(f.ch.col, .45 * p + .3)); rg.addColorStop(.55, hexA(f.ch.col, .18)); rg.addColorStop(1, 'rgba(0,0,0,0)'); g2.fillStyle = rg; g2.fillRect(sx - 160, sy - 260, 320, 280); g2.restore(); }
  if (f.st === 'wake' && f.inv > 0 && game.tick % 4 < 2) o.alpha = .65;
  if (f.st === 'move' && f.mv && f.mv.tele && seg(f) <= 1) o.alpha = seg(f) === 0 ? 1 - f.mt / f.mv.st[1] * .8 : .35;
  if (f.st === 'move' && f.mv && f.mv.stealth && seg(f) === 0) o.alpha = .3; // 잠복: 거의 안 보임
  drawFrame(g2, f.c, idx, sx + ox, sy, f.face, o);
  if (f.flash > 0) drawFrame(g2, f.c, idx, sx + ox, sy, f.face, Object.assign({}, o, { tint: '#ffffff', tintA: .7, alpha: f.flash / 8 }));
}
function hexA(h, a) { const n = parseInt(h.slice(1), 16); return 'rgba(' + (n >> 16) + ',' + (n >> 8 & 255) + ',' + (n & 255) + ',' + a + ')'; }
function drawShots(g2) {
  for (const s of shots) {
    const x = s.x - game.camL, y = GROUND - s.y, dir = Math.sign(s.vx) || 1;
    g2.save(); g2.translate(x, y);
    g2.globalCompositeOperation = 'lighter';
    const rg = g2.createRadialGradient(0, 0, 4, 0, 0, s.r * 1.9); rg.addColorStop(0, 'rgba(255,255,255,.9)'); rg.addColorStop(.4, hexA(s.owner.ch.col, .7)); rg.addColorStop(1, 'rgba(0,0,0,0)');
    g2.fillStyle = rg; g2.beginPath(); g2.arc(0, 0, s.r * 1.9, 0, 7); g2.fill();
    g2.globalCompositeOperation = 'source-over';
    if (s.kind === 'blade') {
      // 초승달 모양 칼날
      g2.scale(dir, 1); g2.fillStyle = '#e8fdff'; g2.strokeStyle = s.owner.ch.col; g2.lineWidth = 3;
      g2.beginPath(); g2.moveTo(-6, -s.r * 1.3); g2.quadraticCurveTo(s.r * 1.4, 0, -6, s.r * 1.3); g2.quadraticCurveTo(s.r * .5, 0, -6, -s.r * 1.3); g2.fill(); g2.stroke();
    } else if (s.kind === 'wave') {
      // 세로로 긴 검기
      g2.scale(dir, 1); g2.fillStyle = '#eef3ff'; g2.strokeStyle = s.owner.ch.col; g2.lineWidth = 3;
      g2.beginPath(); g2.moveTo(-14, -s.r * 2); g2.quadraticCurveTo(s.r * 1.3, 0, -14, s.r * 2); g2.quadraticCurveTo(s.r * .4, 0, -14, -s.r * 2); g2.fill(); g2.stroke();
    } else if (s.kind === 'net') {
      // 그물(NET): 실이 엮인 원
      g2.rotate(s.t * .05 * dir); g2.strokeStyle = '#eaf6ff'; g2.lineWidth = 2;
      g2.beginPath(); g2.arc(0, 0, s.r, 0, 7); g2.stroke();
      for (let k = -2; k <= 2; k++) { const q = k / 2.5 * s.r, h = Math.sqrt(Math.max(0, s.r * s.r - q * q)); g2.beginPath(); g2.moveTo(q, -h); g2.lineTo(q, h); g2.moveTo(-h, q); g2.lineTo(h, q); g2.stroke(); }
    } else if (s.kind === 'dagger') {
      g2.scale(dir, 1); g2.rotate(Math.sin(s.t * .4) * .08); g2.fillStyle = '#ffd0dc'; g2.strokeStyle = '#7a0f2c'; g2.lineWidth = 2;
      g2.beginPath(); g2.moveTo(s.r * 1.5, 0); g2.lineTo(-s.r * .3, -6); g2.lineTo(-s.r * .3, 6); g2.closePath(); g2.fill(); g2.stroke();
      g2.fillStyle = '#3a0a18'; g2.fillRect(-s.r * 1.1, -3, s.r * .8, 6);
    } else if (s.kind === 'star') {
      g2.rotate(s.t * .5 * dir); g2.fillStyle = '#d8ffe2'; g2.strokeStyle = '#1d7a3c'; g2.lineWidth = 2;
      g2.beginPath(); for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2, r = k % 2 ? s.r * .35 : s.r * 1.1; g2.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g2.closePath(); g2.fill(); g2.stroke();
    } else {
      g2.rotate(s.t * .25 * dir);
      g2.fillStyle = '#b3123c'; g2.beginPath(); g2.arc(0, 0, s.r * .62, 0, 7); g2.fill();
      g2.fillStyle = '#ff8fab';
      for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2; g2.save(); g2.rotate(a); g2.fillRect(s.r * .5, -2.5, s.r * .55, 5); g2.beginPath(); g2.arc(s.r * 1.08, 0, 5, 0, 7); g2.fill(); g2.restore(); }
    }
    g2.restore();
  }
}
function drawFx(g2) {
  for (const e of fx) {
    const k = e.t / e.life, x = e.x - game.camL, y = GROUND - e.y;
    g2.save();
    switch (e.type) {
      case 'spark': {
        g2.globalCompositeOperation = 'lighter'; const r = (e.big ? 70 : 42) * (0.4 + k);
        g2.globalAlpha = 1 - k; g2.strokeStyle = '#fff'; g2.lineWidth = e.big ? 5 : 3;
        for (let j = 0; j < 8; j++) { const a = j / 8 * Math.PI * 2 + e.x; g2.beginPath(); g2.moveTo(x + Math.cos(a) * r * .3, y + Math.sin(a) * r * .3); g2.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); g2.stroke(); }
        g2.fillStyle = hexA(e.col || '#ffffff', .8); g2.beginPath(); g2.arc(x, y, r * .35 * (1 - k), 0, 7); g2.fill(); break;
      }
      case 'guard': { g2.globalAlpha = 1 - k; g2.strokeStyle = e.col; g2.lineWidth = 4; const a0 = e.face > 0 ? Math.PI : 0; g2.beginPath(); g2.arc(x, y, 18 + k * 34, a0 - 1.2, a0 + 1.2); g2.stroke(); g2.beginPath(); g2.arc(x, y, 10 + k * 20, a0 - 1.2, a0 + 1.2); g2.stroke(); break; }
      case 'dust': { g2.globalAlpha = .6 * (1 - k); g2.fillStyle = '#d9b3c4'; for (let j = 0; j < (e.big ? 7 : 4); j++) { g2.beginPath(); g2.arc(x + (j - 3) * 14 * (1 + k), y - 6 - k * 14 - (j % 2) * 6, 8 + k * 14, 0, 7); g2.fill(); } break; }
      case 'trail': { g2.globalCompositeOperation = 'lighter'; g2.globalAlpha = .5 * (1 - k); g2.fillStyle = e.col; g2.beginPath(); g2.arc(x, y, (e.big ? 30 : 14) * (1 - k) + 2, 0, 7); g2.fill(); break; }
      case 'ring': { g2.globalCompositeOperation = 'lighter'; g2.globalAlpha = 1 - k; g2.strokeStyle = e.col; g2.lineWidth = 8 * (1 - k) + 1; g2.beginPath(); g2.ellipse(x, y, e.r + k * 220, (e.r + k * 220) * .6, 0, 0, 7); g2.stroke(); break; }
      case 'swipe': {
        // 기본기 휘두름 자국
        const f = e.owner, b = e.box; if (!b) break; const cx = f.x - game.camL, cy = GROUND - f.y;
        g2.globalCompositeOperation = 'lighter'; g2.globalAlpha = .55 * (1 - k); g2.strokeStyle = '#ffffff'; g2.lineWidth = 10 * (1 - k) + 2;
        const mx = cx + (b[0] + b[1]) / 2 * f.face, my = cy - (b[2] + b[3]) / 2, rr = (b[1] - b[0]) / 2 + 10;
        g2.beginPath();
        if (e.kind === 2) g2.arc(cx + 40 * f.face, cy - 120, 110, -Math.PI / 2 - .9, -Math.PI / 2 + .9);
        else g2.ellipse(mx, my, rr, Math.max(14, (b[3] - b[2]) / 2), 0, f.face > 0 ? -1.1 : Math.PI - 1.1, f.face > 0 ? 1.1 : Math.PI + 1.1);
        g2.stroke();
        break;
      }
      case 'arc': { g2.globalCompositeOperation = 'lighter'; g2.globalAlpha = .7 * (1 - k); g2.strokeStyle = e.col; g2.lineWidth = 8 * (1 - k) + 2; g2.beginPath(); if (e.up) g2.arc(x, y, 50 + k * 30, -Math.PI * .9, -Math.PI * .1); else g2.ellipse(x, y, 70 + k * 30, 24, 0, 0, Math.PI * 2 * (1 - k)); g2.stroke(); break; }
      case 'crown': { const f = e.owner; const cx = f.x - game.camL, cy = GROUND - 235; g2.globalCompositeOperation = 'lighter'; g2.globalAlpha = 1 - k; g2.fillStyle = e.col; for (let j = 0; j < 9; j++) { const a = -Math.PI + j / 8 * Math.PI, r0 = 20, r1 = 60 + k * 60; g2.beginPath(); g2.moveTo(cx + Math.cos(a - .12) * r0, cy + Math.sin(a - .12) * r0); g2.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1); g2.lineTo(cx + Math.cos(a + .12) * r0, cy + Math.sin(a + .12) * r0); g2.fill(); } break; }
      case 'vortex': { const f = e.owner; const cx = f.x - game.camL; g2.globalCompositeOperation = 'lighter'; g2.globalAlpha = .55 * (1 - k); g2.strokeStyle = e.col; g2.lineWidth = 10 * (1 - k) + 2; for (let j = 0; j < 3; j++) { g2.beginPath(); g2.ellipse(cx, GROUND - 40 - j * 70 - k * 30, 80 + k * 160 + j * 20, 26 + k * 40, 0, e.t * .3 + j, e.t * .3 + j + 4.2); g2.stroke(); } break; }
      case 'beam': { g2.globalCompositeOperation = 'lighter'; const len = 720; const dir = e.face; g2.globalAlpha = .65 * (1 - k * .6); const lg = g2.createLinearGradient(0, y - 50, 0, y + 50); lg.addColorStop(0, 'rgba(0,0,0,0)'); lg.addColorStop(.5, hexA(e.col, 1)); lg.addColorStop(1, 'rgba(0,0,0,0)'); g2.fillStyle = lg; const x0 = dir > 0 ? x : x - len; g2.fillRect(x0, y - 50 + k * 10, len, 100 - k * 20); g2.fillStyle = 'rgba(255,255,255,.75)'; g2.fillRect(x0, y - 9, len, 18); break; }
    }
    g2.restore();
  }
}
function drawBoxes(g2) {
  for (const f of [game.p1, game.p2]) {
    g2.lineWidth = 2;
    for (const b of hurtBoxes(f)) { g2.strokeStyle = f.inv > 0 ? 'rgba(255,255,255,.6)' : 'rgba(80,170,255,.95)'; g2.fillStyle = 'rgba(80,170,255,.12)'; rectW(g2, b, true); }
    const hb = f.st === 'move' ? moveHitbox(f) : null;
    if (hb) { g2.strokeStyle = 'rgba(255,60,80,1)'; g2.fillStyle = 'rgba(255,60,80,.25)'; rectW(g2, hb, true); }
    g2.strokeStyle = 'rgba(255,255,120,.7)'; g2.beginPath(); g2.moveTo(f.x - game.camL, GROUND - f.y - 6); g2.lineTo(f.x - game.camL, GROUND - f.y + 6); g2.stroke();
  }
  for (const s of shots) { g2.strokeStyle = 'rgba(255,60,80,1)'; rectW(g2, [s.x - s.r, s.x + s.r, s.y - s.r * 1.2, s.y + s.r * 1.2]); }
}
function rectW(g2, b, fill) { const x = b[0] - game.camL, y = GROUND - b[3], w = b[1] - b[0], h = b[3] - b[2]; if (fill) g2.fillRect(x, y, w, h); g2.strokeRect(x, y, w, h); }

function drawHUD(g2) {
  const g = game;
  const bw = 360, bh = 20, top = 26;
  for (const f of [g.p1, g.p2]) {
    const left = f.side === 'p1', x = left ? 40 : W - 40 - bw;
    g2.fillStyle = 'rgba(10,4,14,.85)'; g2.fillRect(x - 4, top - 4, bw + 8, bh + 8);
    g2.fillStyle = '#3a1020'; g2.fillRect(x, top, bw, bh);
    const r = f.hp / f.ch.hp, rs = f.hpShow / f.ch.hp;
    g2.fillStyle = '#ff2d4a'; if (left) g2.fillRect(x + bw * (1 - rs), top, bw * rs, bh); else g2.fillRect(x, top, bw * rs, bh);
    const hg = g2.createLinearGradient(0, top, 0, top + bh); const low = r < .3;
    hg.addColorStop(0, low ? '#ff9a4d' : '#ffe96b'); hg.addColorStop(1, low ? '#e0471f' : '#f2a516');
    g2.fillStyle = hg; if (left) g2.fillRect(x + bw * (1 - r), top, bw * r, bh); else g2.fillRect(x, top, bw * r, bh);
    g2.fillStyle = 'rgba(255,255,255,.35)'; if (left) g2.fillRect(x + bw * (1 - r), top + 2, bw * r, 3); else g2.fillRect(x, top + 2, bw * r, 3);
    g2.font = '17px "Black Han Sans", sans-serif'; g2.textBaseline = 'top'; g2.fillStyle = '#fff'; g2.strokeStyle = '#1a0610'; g2.lineWidth = 4;
    const nm = (f.side === 'p1' ? (g.mode === 'watch' ? 'CPU ' : '1P ') : (g.mode === 'cpu' || g.mode === 'watch' ? 'CPU ' : g.mode === 'train' ? '연습 ' : '2P ')) + f.ch.name;
    g2.textAlign = left ? 'left' : 'right'; const nx = left ? x : x + bw;
    g2.strokeText(nm, nx, top + bh + 6); g2.fillText(nm, nx, top + bh + 6);
    if (g.mode !== 'train') for (let k = 0; k < 2; k++) { const cx = left ? x + bw - 12 - k * 22 : x + 12 + k * 22; g2.beginPath(); g2.arc(cx, top + bh + 16, 7, 0, 7); g2.fillStyle = f.wins > k ? '#ffd23f' : 'rgba(255,255,255,.15)'; g2.fill(); g2.strokeStyle = '#1a0610'; g2.lineWidth = 2; g2.stroke(); }
    const pw = 200, ph = 14, py = H - 34, px = left ? 30 : W - 30 - pw;
    g2.fillStyle = 'rgba(10,4,14,.85)'; g2.fillRect(px - 3, py - 3, pw + 6, ph + 6);
    const stocks = Math.floor(f.power / 100), part = (f.power % 100) / 100;
    g2.fillStyle = '#1d2440'; g2.fillRect(px, py, pw, ph);
    const pg = g2.createLinearGradient(px, 0, px + pw, 0); pg.addColorStop(0, '#36c5ff'); pg.addColorStop(1, '#8cf0ff');
    g2.fillStyle = stocks >= 3 ? '#ffd23f' : pg; const fillW = stocks >= 3 ? pw : pw * part;
    if (left) g2.fillRect(px, py, fillW, ph); else g2.fillRect(px + pw - fillW, py, fillW, ph);
    if (f.maxT > 0) { g2.fillStyle = 'rgba(255,60,120,.85)'; const mw = pw * f.maxT / 600; if (left) g2.fillRect(px, py + ph - 4, mw, 4); else g2.fillRect(px + pw - mw, py + ph - 4, mw, 4); }
    g2.font = '20px "Black Han Sans", sans-serif'; g2.textBaseline = 'middle'; g2.textAlign = left ? 'left' : 'right';
    const tx = left ? px + pw + 10 : px - 10; const txt = (f.maxT > 0 ? 'MAX ' : '') + stocks;
    g2.lineWidth = 4; g2.strokeStyle = '#1a0610'; g2.strokeText(txt, tx, py + ph / 2); g2.fillStyle = stocks ? '#ffd23f' : '#8a90a8'; g2.fillText(txt, tx, py + ph / 2);
    g2.font = '12px "Jua", sans-serif'; g2.fillStyle = '#cfe9ff'; g2.textAlign = left ? 'left' : 'right'; g2.fillText('파워', left ? px : px + pw, py - 11);
  }
  g2.fillStyle = 'rgba(10,4,14,.9)'; g2.fillRect(W / 2 - 34, 14, 68, 50);
  g2.strokeStyle = '#ffd23f'; g2.lineWidth = 2; g2.strokeRect(W / 2 - 34, 14, 68, 50);
  g2.font = '36px "Black Han Sans", sans-serif'; g2.textAlign = 'center'; g2.textBaseline = 'middle'; g2.fillStyle = '#fff';
  g2.fillText(g.mode === 'train' ? '∞' : String(Math.max(0, Math.ceil(g.roundT / 60))), W / 2, 41);
  if (g.mode === 'train' && g.opt.frameInfo) drawTrainInfo(g2);
  if (g.cmdShow) {
    const c = g.cmdShow, a = Math.min(1, c.t / 15);
    g2.save(); g2.globalAlpha = a; g2.textAlign = 'center'; g2.textBaseline = 'middle';
    g2.fillStyle = 'rgba(10,4,14,.75)'; g2.fillRect(W / 2 - 150, 138, 300, 50);
    g2.font = '15px "Jua", sans-serif'; g2.fillStyle = '#ffd23f'; g2.fillText('커맨드 성공! ' + c.txt, W / 2, 152);
    g2.font = '20px "Black Han Sans", sans-serif'; g2.fillStyle = '#fff'; g2.fillText(c.name, W / 2, 174);
    g2.restore();
  }
}
const ARROW = { 1: '↙', 2: '↓', 3: '↘', 4: '←', 5: '·', 6: '→', 7: '↖', 8: '↑', 9: '↗' };
const BNAME = { A: 'A', B: 'B', C: 'C', D: 'D', ev: '회피', sp: '필살', hy: '초필' };
function drawTrainInfo(g2) {
  const g = game;
  g2.textAlign = 'left'; g2.textBaseline = 'middle';
  const L = g.inputLog; let y = 104;
  g2.fillStyle = 'rgba(10,4,14,.55)'; g2.fillRect(8, 92, 98, Math.min(L.length, 12) * 20 + 10);
  for (let k = L.length - 1, n = 0; k >= 0 && n < 12; k--, n++) {
    const e = L[k]; g2.font = '17px "Black Han Sans", sans-serif'; g2.fillStyle = '#fff'; g2.fillText(ARROW[e.d], 16, y);
    let bx = 38; for (const b of e.b) { const c = { A: '#ff5b6e', B: '#ffd23f', C: '#4dd6ff', D: '#7cff8a' }[b] || '#e7c6ff'; g2.fillStyle = c; g2.font = (b.length > 1 ? 12 : 16) + 'px "Black Han Sans", sans-serif'; g2.fillText(BNAME[b], bx, y); bx += b.length > 1 ? 26 : 14; }
    y += 20;
  }
  const lines = [['기술', g.lastMove.p1 || '-']];
  if (g.lastHit && g.lastHit.side === 'p1') lines.push([g.lastHit.blocked ? '막힘' : '적중', g.lastHit.dmg + ' 피해']);
  if (g.lastCombo && g.lastCombo.side === 'p1') lines.push(['콤보', g.lastCombo.n + '타 · ' + g.lastCombo.dmg]);
  if (g.adv) lines.push([(g.adv.blocked ? '가드 시 ' : '적중 시 ') + '이득', (g.adv.v > 0 ? '+' : '') + g.adv.v + 'F']);
  lines.push(['방향', g.p1.face > 0 ? '오른쪽 보는 중 (→가 앞)' : '왼쪽 보는 중 (←가 앞)']);
  const bx = W - 236; g2.fillStyle = 'rgba(10,4,14,.55)'; g2.fillRect(bx - 8, 92, 236, lines.length * 22 + 10);
  let yy = 104; for (const [a, b] of lines) { g2.font = '13px "Jua", sans-serif'; g2.fillStyle = '#ffb3c1'; g2.fillText(a, bx, yy); g2.font = '15px "Jua", sans-serif'; g2.fillStyle = '#fff'; g2.fillText(b, bx + 64, yy); yy += 22; }
}
function render() {
  if (!game) return;
  const g = game;
  ctx.setTransform(cvs.width / W, 0, 0, cvs.height / H, 0, 0);
  ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
  const sh = g.shake ? (rnd() - .5) * g.shake * 2 : 0;
  ctx.save(); ctx.translate(sh, sh * .5);
  drawStage(ctx, g.camX - W / 2, g.tick);
  if (g.superT > 0) { ctx.fillStyle = 'rgba(5,0,10,' + (.75 * Math.min(1, (34 - g.superT) / 6 + .3)) + ')'; ctx.fillRect(-20, -20, W + 40, H + 40); const by = g.superBy; if (by) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; const rx = by.x - g.camL, ry = GROUND - 110; const rg = ctx.createRadialGradient(rx, ry, 5, rx, ry, 260); rg.addColorStop(0, hexA(by.ch.col, .7)); rg.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = rg; ctx.fillRect(rx - 270, ry - 270, 540, 540); ctx.restore(); } }
  else if ((g.p1.mv && g.p1.mv.hyper) || (g.p2.mv && g.p2.mv.hyper)) { ctx.fillStyle = 'rgba(5,0,10,.35)'; ctx.fillRect(-20, -20, W + 40, H + 40); }
  drawShadow(ctx, g.p1, g.p1.x - g.camL); drawShadow(ctx, g.p2, g.p2.x - g.camL);
  const front = (f) => f.st === 'move' ? 2 : f.st === 'hit' || f.st === 'fall' || f.st === 'down' ? 0 : 1;
  const order = front(g.p1) >= front(g.p2) ? [g.p2, g.p1] : [g.p1, g.p2];
  for (const f of order) drawFighter(ctx, f);
  drawShots(ctx); drawFx(ctx);
  if (g.opt.boxes && g.mode === 'train') drawBoxes(ctx);
  for (const e of floatTxt) { ctx.globalAlpha = 1 - e.t / 40; ctx.font = '22px "Black Han Sans", sans-serif'; ctx.textAlign = 'center'; ctx.lineWidth = 4; ctx.strokeStyle = '#1a0610'; ctx.strokeText(e.txt, e.x - g.camL, GROUND - e.y); ctx.fillStyle = e.col; ctx.fillText(e.txt, e.x - g.camL, GROUND - e.y); ctx.globalAlpha = 1; }
  ctx.restore();
  if (g.superT > 0 && g.superBy) { const by = g.superBy; const k = 1 - g.superT / 34; ctx.save(); ctx.globalAlpha = Math.min(1, k * 4) * (g.superT > 6 ? 1 : g.superT / 6); ctx.font = '44px "Black Han Sans", sans-serif'; ctx.textAlign = by.side === 'p1' ? 'left' : 'right'; ctx.textBaseline = 'middle'; const tx = by.side === 'p1' ? 40 + (1 - Math.min(1, k * 3)) * -120 : W - 40 + (1 - Math.min(1, k * 3)) * 120; ctx.lineWidth = 7; ctx.strokeStyle = '#1a0610'; ctx.strokeText(g.superName, tx, 150); ctx.fillStyle = by.ch.col2; ctx.fillText(g.superName, tx, 150); ctx.restore(); }
  drawHUD(ctx);
}

/* 고정 60틱 루프 */
let acc = 0, lastT = 0;
function loop(ts) {
  requestAnimationFrame(loop);
  if (screen === 'viewer') { viewerTick(ts); return; }
  if (!game || screen !== 'play') return;
  if (!lastT) lastT = ts; const dt = Math.min(100, ts - lastT); lastT = ts;
  acc += dt; let n = 0;
  while (acc >= 1000 / 60 && n < 5) { step(); acc -= 1000 / 60; n++; }
  if (n >= 5) acc = 0;
  render();
}

/* ───────── 메뉴 ───────── */
let screen = 'title';
function showScreen(s) {
  screen = s;
  for (const el of document.querySelectorAll('.screen')) el.classList.toggle('hidden', el.id !== 'sc-' + s);
  document.body.dataset.screen = s;
  $('#touchPad').classList.toggle('hidden', !(s === 'play' && (isTouch || touchForced)));
  $('#trainBar').classList.toggle('hidden', !(s === 'play' && game && game.mode === 'train'));
  $('#playBar').classList.toggle('hidden', s !== 'play');
  $('#tbBtn').classList.toggle('hidden', !(game && game.mode === 'train'));
  if (s !== 'play') { $('#banner').classList.add('hidden'); bannerT = 0; for (const c of ['#combo1', '#combo2']) $(c).classList.remove('show'); }
  if (s === 'play' || s === 'viewer') { lastT = 0; acc = 0; resize(); }
}
function togglePause() { if (!game) return; game.paused = !game.paused; $('#sc-pause').classList.toggle('hidden', !game.paused); }
const sel = { mode: 'train', p1: 'nk', p2: 'cv', cpuLv: 2, easy: false };
function portrait(c, el, flip) {
  const cv = document.createElement('canvas'); cv.width = 240; cv.height = 250; const g2 = cv.getContext('2d');
  g2.imageSmoothingQuality = 'high';
  drawFrame(g2, c, ANIM.idle[0], 120, 244, flip ? -1 : 1, { scale: .95 });
  el.innerHTML = ''; el.appendChild(cv);
}
function buildSelect() {
  for (const side of ['p1', 'p2']) {
    const box = $('#pick-' + side); box.innerHTML = '';
    for (const c of CHARS) {
      const b = document.createElement('button'); b.className = 'pick' + (sel[side] === c ? ' on' : ''); b.type = 'button';
      b.innerHTML = '<span class="pf"></span><b>' + CH[c].name + '</b><small>' + CH[c].en + '</small>';
      b.style.setProperty('--cc', CH[c].col);
      portrait(c, b.querySelector('.pf'), side === 'p2');
      b.onclick = () => { sel[side] = c; sfx.sel(); buildSelect(); };
      box.appendChild(b);
    }
    $('#info-' + side).textContent = CH[sel[side]].blurb + (side === 'p2' && sel.p1 === sel.p2 ? ' (같은 캐릭터라 2P는 색이 바뀌어요)' : '');
  }
  $('#p2Title').textContent = sel.mode === 'cpu' || sel.mode === 'watch' ? '컴퓨터' : sel.mode === 'train' ? '연습 상대' : '2P';
  $('#cpuRow').classList.toggle('hidden', sel.mode !== 'cpu' && sel.mode !== 'watch');
  for (const b of document.querySelectorAll('[data-lv]')) b.classList.toggle('on', +b.dataset.lv === sel.cpuLv);
  $('#easyChk').checked = sel.easy;
  $('#modeName').textContent = { train: '연습 모드', cpu: '컴퓨터와 대전', versus: '2인 대전', watch: '컴퓨터끼리 관전' }[sel.mode];
}
function updateTrainUI() {
  if (!game) return;
  for (const s of document.querySelectorAll('#trainBar select')) s.value = String(game.opt[s.dataset.opt]);
  for (const c of document.querySelectorAll('#trainBar input[type=checkbox]')) c.checked = !!game.opt[c.dataset.opt];
}
function moveListHTML(c) {
  const ch = CH[c];
  const rows = [
    ['이동', '→ 앞으로 · ← 뒤로 · →→ 달리기 · ←← 백 스텝 · ↑ 점프 · ↓ 앉기'],
    ['가드', '← (서서 막기) · ↙ (앉아 막기) — 상대 반대쪽을 누르면 돼요'],
    ['기본기', 'A 약 펀치 · B 약 킥 · C 강 펀치 · D 강 돌려차기'],
    ['어퍼컷 (대공)', '↓ + C'], ['하단 털기 (넘어뜨림)', '↓ + D'], ['특수기 내려치기 (중단)', '→ + A'],
    ['역가드 점프 공격', '점프 중 아무 버튼 (상대를 넘어가며 치면 반대로 막아야 해요)'],
    ['잡기', '가까이서 → + C · 뒤잡기 ← + C (상대를 뒤로 던져 자리 바꾸기)'],
    ['긴급 회피', 'A + B (상대를 지나쳐 뒤로 돌아갈 수 있어요)']
  ];
  for (const id of CMDS[c]) { const m = MV[id]; rows.push([(m.hyper ? '★ ' : '◆ ') + m.ko + (m.hyper ? ' (파워 1칸)' : ''), '<b class="cmd">' + CMD_TXT[m.cmd] + '</b> + ' + (m.btn === 'P' ? '펀치 (A 또는 C)' : '킥 (B 또는 D)')]); }
  rows.push(['MAX 발동', 'C + D (파워 1칸, 10초 동안 공격력 25%↑)'], ['가드 캔슬', '막는 순간 C + D (파워 1칸)'], ['콤보 캔슬', '기본기가 맞거나 막힐 때 바로 커맨드 입력']);
  return '<h3 style="color:' + ch.col + '">' + ch.name + '</h3><table>' + rows.map((r) => '<tr><th>' + r[0] + '</th><td>' + r[1] + '</td></tr>').join('') + '</table>';
}

/* ───────── 동작 보기 ───────── */
const VW = { c: 'nk', sub: 0, playing: true, fps: 12, flip: false, frame: 0, last: 0, acc: 0, mode: 'sub', cmp: false };
function viewerList() {
  if (VW.mode === 'all') return [{ ko: '72프레임 전체', fr: Array.from({ length: 72 }, (_, i) => i) }];
  return SUBS[VW.c].subs;
}
function buildViewer() {
  const list = $('#vList'); list.innerHTML = '';
  for (const c of CHARS) $('#vc-' + c).classList.toggle('on', VW.c === c && !VW.cmp);
  $('#vAll').classList.toggle('on', VW.mode === 'all'); $('#vCmp').classList.toggle('on', VW.cmp);
  viewerList().forEach((s, i) => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'vitem' + (i === VW.sub ? ' on' : '');
    b.innerHTML = '<b>' + s.ko + '</b><small>' + s.fr.length + '프레임</small>';
    b.onclick = () => { VW.sub = i; VW.frame = 0; buildViewer(); };
    list.appendChild(b);
  });
  $('#vFps').value = VW.fps; $('#vFpsT').textContent = VW.fps + ' FPS';
  $('#vPlay').textContent = VW.playing ? '⏸ 멈춤' : '▶ 재생';
}
function viewerTick(ts) {
  const vc = $('#viewCanvas'); const g2 = vc.getContext('2d');
  if (!VW.last) VW.last = ts; const dt = Math.min(200, ts - VW.last); VW.last = ts;
  const L = viewerList(); if (VW.sub >= L.length) VW.sub = 0; const s = L[VW.sub];
  if (VW.frame >= s.fr.length) VW.frame = 0;
  if (VW.playing) { VW.acc += dt; const per = 1000 / VW.fps; while (VW.acc >= per) { VW.acc -= per; VW.frame = (VW.frame + 1) % s.fr.length; } }
  const w = vc.width, h = vc.height; g2.setTransform(1, 0, 0, 1, 0, 0);
  g2.fillStyle = '#1b0a24'; g2.fillRect(0, 0, w, h);
  const sc = Math.min(w / (VW.cmp ? 230 * CHARS.length + 60 : 380), h / 300); const gy = h * .88;
  g2.strokeStyle = 'rgba(255,255,255,.07)'; g2.lineWidth = 1; for (let x = 0; x < w; x += 32 * sc) { g2.beginPath(); g2.moveTo(x, 0); g2.lineTo(x, h); g2.stroke(); } for (let y = gy % (32 * sc); y < h; y += 32 * sc) { g2.beginPath(); g2.moveTo(0, y); g2.lineTo(w, y); g2.stroke(); }
  g2.strokeStyle = 'rgba(255,180,200,.6)'; g2.lineWidth = 2; g2.beginPath(); g2.moveTo(0, gy); g2.lineTo(w, gy); g2.stroke();
  g2.imageSmoothingQuality = 'high';
  const idx = s.fr[VW.frame];
  const chars = VW.cmp ? CHARS.map((c, k) => [c, w / 2 + (k - (CHARS.length - 1) / 2) * 230 * sc, k < CHARS.length / 2 ? 1 : -1]) : [[VW.c, w / 2, VW.flip ? -1 : 1]];
  for (const [c, x, face] of chars) {
    g2.fillStyle = 'rgba(0,0,0,.35)'; g2.beginPath(); g2.ellipse(x, gy + 2, 60 * sc, 10 * sc, 0, 0, 7); g2.fill();
    drawFrame(g2, c, idx, x, gy, face, { scale: sc });
    g2.strokeStyle = '#ffd23f'; g2.lineWidth = 2; g2.beginPath(); g2.moveTo(x - 8, gy); g2.lineTo(x + 8, gy); g2.moveTo(x, gy - 8); g2.lineTo(x, gy + 8); g2.stroke();
  }
  const strip = $('#vStrip'); const key = VW.c + VW.sub + VW.mode;
  if (strip.dataset.key !== key) {
    strip.dataset.key = key; strip.innerHTML = '';
    s.fr.forEach((fi, k) => { const cvv = document.createElement('canvas'); cvv.width = 96; cvv.height = 96; const gg = cvv.getContext('2d'); gg.imageSmoothingQuality = 'high'; drawFrame(gg, VW.c, fi, 48, 94, 1, { scale: .34 }); const b = document.createElement('button'); b.type = 'button'; b.className = 'vf'; b.appendChild(cvv); const n = document.createElement('i'); n.textContent = k + 1; b.appendChild(n); b.onclick = () => { VW.frame = k; VW.playing = false; buildViewer(); }; strip.appendChild(b); });
  }
  [...strip.children].forEach((b, k) => b.classList.toggle('on', k === VW.frame));
  $('#vInfo').textContent = (VW.cmp ? '두 캐릭터 크기 비교' : SUBS[VW.c].name) + ' · ' + (FRAME_KO[idx] || '') + ' · ' + (VW.frame + 1) + ' / ' + s.fr.length;
}

/* ───────── 터치 ───────── */
const isTouch = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
let touchForced = false;
function setupTouch() {
  const stick = $('#stick'), knob = $('#knob'); let sid = null, cx = 0, cy = 0;
  const setDir = (dx, dy) => {
    const r = Math.hypot(dx, dy), max = stick.offsetWidth * .42;
    const k = r > max ? max / r : 1; knob.style.transform = 'translate(' + (dx * k) + 'px,' + (dy * k) + 'px)';
    // 8방향: 각도로 나눠 커맨드(↓ →)가 잘 들어가게
    touch.l = touch.r = touch.u = touch.d = 0;
    if (r < max * .28) return;
    const oct = Math.round(Math.atan2(dy, dx) / (Math.PI / 4));
    const map = { 0: 'r', 1: 'rd', 2: 'd', 3: 'ld', 4: 'l', '-4': 'l', '-3': 'lu', '-2': 'u', '-1': 'ru' };
    for (const ch of map[oct]) touch[ch] = 1;
  };
  stick.addEventListener('pointerdown', (e) => { sid = e.pointerId; stick.setPointerCapture(sid); const r = stick.getBoundingClientRect(); cx = r.left + r.width / 2; cy = r.top + r.height / 2; setDir(e.clientX - cx, e.clientY - cy); actx(); });
  stick.addEventListener('pointermove', (e) => { if (e.pointerId === sid) setDir(e.clientX - cx, e.clientY - cy); });
  const end = (e) => { if (e.pointerId !== sid) return; sid = null; knob.style.transform = ''; touch.l = touch.r = touch.u = touch.d = 0; };
  stick.addEventListener('pointerup', end); stick.addEventListener('pointercancel', end);
  for (const b of document.querySelectorAll('[data-k]')) {
    const k = b.dataset.k;
    b.addEventListener('pointerdown', (e) => { e.preventDefault(); b.setPointerCapture(e.pointerId); touch[k] = 1; touchHit[k] = true; b.classList.add('down'); actx(); });
    const up = () => { touch[k] = 0; b.classList.remove('down'); };
    b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('lostpointercapture', up);
  }
}

/* ───────── 시작 ───────── */
function titleArt() {
  const el = $('#titleArt'); if (!el) return; el.innerHTML = '';
  const cv = document.createElement('canvas'); cv.width = 760; cv.height = 300; const g2 = cv.getContext('2d'); g2.imageSmoothingQuality = 'high';
  drawFrame(g2, 'ne', F(1, 1), 60, 268, 1, { scale: .74, alpha: .65 });
  drawFrame(g2, 'hv', F(1, 1), 710, 268, -1, { scale: .74, alpha: .65 });
  drawFrame(g2, 'tc', F(1, 1), 150, 280, 1, { scale: .86, alpha: .8 });
  drawFrame(g2, 'fl', F(1, 1), 620, 280, -1, { scale: .86, alpha: .8 });
  drawFrame(g2, 'nk', F(5, 2), 270, 292, 1, { scale: 1.05 });
  drawFrame(g2, 'cv', F(5, 7), 500, 292, -1, { scale: 1.05 });
  g2.font = '64px "Black Han Sans", sans-serif'; g2.textAlign = 'center'; g2.textBaseline = 'middle';
  g2.lineWidth = 8; g2.strokeStyle = '#3b0018'; g2.strokeText('VS', 385, 60); g2.fillStyle = '#ffd23f'; g2.fillText('VS', 385, 60);
  el.appendChild(cv);
}
function init() {
  resize(); setupTouch();
  const base = (document.querySelector('meta[name=bf-assets]') || {}).content || 'bio-fighters/img/';
  loadImages(base, () => {
    $('#loading').classList.add('hidden'); showScreen('title'); buildSelect(); titleArt();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(titleArt);
  }, (p, fn) => { if (p < 0) { $('#loadTxt').textContent = '그림을 불러오지 못했어요: ' + fn; return; } $('#loadBar').style.width = (p * 100) + '%'; });
  requestAnimationFrame(loop);
  document.querySelectorAll('[data-mode]').forEach((b) => b.onclick = () => { sel.mode = b.dataset.mode; sfx.ok(); actx(); showScreen('select'); buildSelect(); });
  document.querySelectorAll('[data-lv]').forEach((b) => b.onclick = () => { sel.cpuLv = +b.dataset.lv; sfx.sel(); buildSelect(); });
  $('#easyChk').onchange = (e) => { sel.easy = e.target.checked; };
  $('#goViewer').onclick = () => { sfx.ok(); actx(); showScreen('viewer'); buildViewer(); };
  $('#selBack').onclick = () => showScreen('title');
  $('#selGo').onclick = () => { sfx.ok(); newGame({ mode: sel.mode, p1: sel.p1, p2: sel.p2, cpuLv: sel.cpuLv, easy: sel.easy }); };
  $('#pauseBtn').onclick = togglePause;
  $('#resume').onclick = togglePause;
  const leave = (to) => { game.running = false; game.paused = false; $('#sc-pause').classList.add('hidden'); showScreen(to); if (to === 'select') buildSelect(); };
  $('#toSelect').onclick = () => leave('select');
  $('#toTitle').onclick = () => leave('title');
  $('#resAgain').onclick = () => newGame({ mode: game.mode, p1: game.p1.c, p2: game.p2.c, cpuLv: game.opt.cpuLv, easy: game.opt.easy });
  $('#resSelect').onclick = () => { showScreen('select'); buildSelect(); };
  $('#resTitle2').onclick = () => showScreen('title');
  const openMoves = () => { const a = game ? game.p1.c : sel.p1; let b = game ? game.p2.c : sel.p2; if (b === a) b = RIVAL[a]; $('#mlBody').innerHTML = '<p class="ml-note">→는 <b>상대가 있는 쪽</b>, ←는 반대쪽이에요. 자리가 바뀌면 커맨드 방향도 거꾸로 돼요.</p>' + moveListHTML(a) + '<div class="ml-sep"></div>' + moveListHTML(b); $('#sc-moves').classList.remove('hidden'); };
  $('#movesBtn').onclick = () => { if (game && game.running && !game.paused) togglePause(); openMoves(); };
  $('#movesBtn2').onclick = openMoves;
  $('#mlClose').onclick = () => $('#sc-moves').classList.add('hidden');
  $('#keysBtn').onclick = () => $('#sc-keys').classList.remove('hidden');
  $('#keysClose').onclick = () => $('#sc-keys').classList.add('hidden');
  $('#tbBtn').onclick = () => document.body.classList.toggle('tbOpen');
  $('#touchToggle').onclick = () => { touchForced = !touchForced; showScreen(screen); };
  $('#sndBtn').onclick = () => { SND.on = !SND.on; $('#sndBtn').textContent = SND.on ? '🔊' : '🔇'; };
  document.querySelectorAll('#trainBar select').forEach((s) => s.onchange = () => { game.opt[s.dataset.opt] = s.value; if (s.dataset.opt === 'dummy') game.p2.ai = null; s.blur(); });
  document.querySelectorAll('#trainBar input[type=checkbox]').forEach((c) => c.onchange = () => { game.opt[c.dataset.opt] = c.checked; if (c.dataset.opt === 'easy') document.body.classList.toggle('easy', c.checked); c.blur(); });
  $('#tReset').onclick = () => { resetPositions(); game.adv = null; game.lastHit = null; game.lastCombo = null; };
  $('#tSwap').onclick = () => { game.swapped = !game.swapped; resetPositions(game.swapped); };
  $('#tRec').onclick = () => { const r = game.rec; if (!r.on) { r.on = true; r.play = false; r.data = []; $('#tRec').textContent = '■ 녹화 끝'; } else { r.on = false; $('#tRec').textContent = '● 녹화'; } };
  $('#tPlay').onclick = () => { const r = game.rec; if (!r.data.length) return; r.on = false; r.play = !r.play; r.i = 0; game.opt.dummy = r.play ? 'record' : 'stand'; $('#tRec').textContent = '● 녹화'; $('#tPlay').textContent = r.play ? '■ 재생 끝' : '▶ 재생'; updateTrainUI(); };
  for (const c of CHARS) $('#vc-' + c).onclick = () => { VW.c = c; VW.sub = 0; VW.frame = 0; VW.cmp = false; buildViewer(); };
  $('#vAll').onclick = () => { VW.mode = VW.mode === 'all' ? 'sub' : 'all'; VW.sub = 0; VW.frame = 0; buildViewer(); };
  $('#vCmp').onclick = () => { VW.cmp = !VW.cmp; buildViewer(); };
  $('#vPlay').onclick = () => { VW.playing = !VW.playing; buildViewer(); };
  $('#vPrev').onclick = () => { const s = viewerList()[VW.sub]; VW.playing = false; VW.frame = (VW.frame + s.fr.length - 1) % s.fr.length; buildViewer(); };
  $('#vNext').onclick = () => { const s = viewerList()[VW.sub]; VW.playing = false; VW.frame = (VW.frame + 1) % s.fr.length; buildViewer(); };
  $('#vFlip').onclick = () => { VW.flip = !VW.flip; };
  $('#vFps').oninput = (e) => { VW.fps = +e.target.value; $('#vFpsT').textContent = VW.fps + ' FPS'; };
  $('#vBack').onclick = () => showScreen('title');
  $('#vTry').onclick = () => { sel.mode = 'train'; sel.p1 = VW.c; sel.p2 = RIVAL[VW.c]; newGame({ mode: 'train', p1: sel.p1, p2: sel.p2 }); };
}
window.BF = { get game() { return game; }, MV, CH, CHARS, CMDS, newGame, step, render, showScreen, sel, resetPositions, F, MOTION, pushApart };
init();
})();
