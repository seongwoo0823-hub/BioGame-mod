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
    key: 'nk', side: 'immune', name: 'NK 세포', en: 'NATURAL KILLER', col: '#5ee0ff', col2: '#c9f6ff', hp: 1000, hw: 40,
    walk: 3.2, back: 2.7, run: 7.8, jv: 15.8, jx: 4.1, dmg: 1.0, weight: 1.0,
    blurb: '빠른 면역 세포. 장풍·대공·돌진 킥으로 몰아붙이는 정석형이에요.'
  },
  cv: {
    key: 'cv', side: 'pathogen', name: '코로나 바이러스', en: 'CORONAVIRUS', col: '#ff4d6d', col2: '#ffb3c1', hp: 1000, hw: 50,
    walk: 2.6, back: 2.2, run: 6.6, jv: 15.2, jx: 3.7, dmg: 1.12, weight: 1.15,
    blurb: '느리지만 한 방이 무거운 병원체. 커맨드 잡기와 돌진으로 압박해요.'
  },
  tc: {
    key: 'tc', side: 'immune', name: '세포독성 T세포', en: 'KILLER T CELL', col: '#8fb4ff', col2: '#e3ebff', hp: 1000, hw: 40, reachP: 1.45,
    walk: 3.0, back: 2.5, run: 7.4, jv: 15.6, jx: 4.0, dmg: 1.05, weight: 1.0,
    blurb: '검을 든 면역 세포. 펀치 버튼이 검 베기라 공격이 길게 닿는 밸런스형이에요.'
  },
  fl: {
    key: 'fl', side: 'pathogen', name: '인플루엔자', en: 'INFLUENZA', col: '#5dff8a', col2: '#c8ffd6', hp: 960, hw: 38,
    walk: 3.7, back: 3.1, run: 9.2, jv: 16.6, jx: 4.6, dmg: 0.98, weight: 0.9,
    blurb: '아주 빠른 닌자형 바이러스. 표창과 순간이동으로 상대 뒤로 돌아가요.'
  },
  ne: {
    key: 'ne', side: 'immune', name: '호중구', en: 'NEUTROPHIL', col: '#7fc8ff', col2: '#e6f3ff', hp: 1080, hw: 46,
    walk: 2.8, back: 2.3, run: 7.0, jv: 15.0, jx: 3.8, dmg: 1.06, weight: 1.12,
    blurb: '방패를 든 선봉대 면역 세포. 그물(NET)로 묶고 탐식 잡기로 삼켜요.'
  },
  hv: {
    key: 'hv', side: 'pathogen', name: 'HIV', en: 'HIV RETROVIRUS', col: '#ff3d6e', col2: '#ffc2d2', hp: 940, hw: 38, reachP: 1.2,
    walk: 3.6, back: 3.0, run: 9.0, jv: 16.4, jx: 4.5, dmg: 1.0, weight: 0.92,
    blurb: '쌍단검 암살자형 바이러스. 숨었다가 하단 찌르기와 난도질로 파고들어요.'
  },
  mp: {
    key: 'mp', name: '대식세포', en: 'MACROPHAGE', col: '#ffc24a', col2: '#fff0c8', hp: 1140, hw: 52, side: 'immune',
    walk: 2.4, back: 2.0, run: 6.4, jv: 14.6, jx: 3.5, dmg: 1.14, weight: 1.25,
    blurb: '거대한 위족 주먹의 잡기 장인. 멀리서 팔을 뻗고, 가까이 오면 통째로 삼켜요.'
  },
  ms: {
    key: 'ms', name: '황색포도상구균 MRSA', en: 'STAPH MRSA', col: '#e8b62c', col2: '#fff0b0', hp: 1080, hw: 48, side: 'pathogen',
    walk: 2.7, back: 2.3, run: 6.9, jv: 15.0, jx: 3.8, dmg: 1.1, weight: 1.15,
    blurb: '약이 안 듣는 내성균 싸움꾼. 포도알 덩어리를 던지고 땅을 내리쳐 흔들어요.'
  },
  bc: {
    key: 'bc', name: 'B세포', en: 'B CELL', col: '#63b8ff', col2: '#e0f1ff', hp: 980, hw: 40, side: 'immune',
    walk: 3.1, back: 2.7, run: 7.6, jv: 15.8, jx: 4.1, dmg: 0.98, weight: 0.98,
    blurb: '항체를 쏘는 원거리 전술가. 항체 탄환과 대공으로 상대를 다가오지 못하게 해요.'
  },
  eb: {
    key: 'eb', name: '에볼라 바이러스', en: 'EBOLA', col: '#ff5a3a', col2: '#ffcdb8', hp: 1000, hw: 42, side: 'pathogen', reachP: 1.35,
    walk: 3.0, back: 2.5, run: 7.4, jv: 15.4, jx: 4.0, dmg: 1.05, weight: 1.0,
    blurb: '채찍을 쓰는 중거리 압박형. 긴 채찍으로 멀리서 때리고 끌어당겨 잡아요.'
  },
  dc: {
    key: 'dc', name: '수지상세포', en: 'DENDRITIC CELL', col: '#b9a8ff', col2: '#ece6ff', hp: 960, hw: 40, side: 'immune',
    walk: 3.4, back: 2.9, run: 8.4, jv: 16.2, jx: 4.4, dmg: 1.0, weight: 0.95,
    blurb: '가지 돌기 발톱의 정찰병. 항원 파동으로 탐지하고 빠른 할퀴기로 몰아쳐요.'
  },
  ec: {
    key: 'ec', name: '병원성 대장균 O157', en: 'E. COLI O157', col: '#7dff4a', col2: '#dcffc8', hp: 1000, hw: 40, side: 'pathogen',
    walk: 3.3, back: 2.8, run: 8.2, jv: 15.8, jx: 4.3, dmg: 1.03, weight: 1.0,
    blurb: '편모로 달리는 킥복서. 독소 구체를 던지고 연속 발차기로 밀어붙여요.'
  },
  eo: {
    key: 'eo', name: '호산구', en: 'EOSINOPHIL', col: '#ff8fb8', col2: '#ffe0ec', hp: 1000, hw: 42, side: 'immune', reachP: 1.3,
    walk: 3.0, back: 2.6, run: 7.6, jv: 15.6, jx: 4.0, dmg: 1.04, weight: 1.0,
    blurb: '창을 든 기생충 사냥꾼. 길게 닿는 찌르기와 과립 탄으로 정확하게 노려요.'
  },
  sa: {
    key: 'sa', name: '살모넬라균', en: 'SALMONELLA', col: '#ff9a3c', col2: '#ffe2c4', hp: 950, hw: 38, side: 'pathogen', reachP: 1.2,
    walk: 3.7, back: 3.1, run: 9.2, jv: 16.4, jx: 4.6, dmg: 0.98, weight: 0.92,
    blurb: '여러 편모로 빠르게 달리는 교란형. 독침을 쏘고 상대 뒤로 휙 돌아가요.'
  },
  mc: {
    key: 'mc', name: '비만세포', en: 'MAST CELL', col: '#ffb33a', col2: '#ffe9c2', hp: 1120, hw: 50, side: 'immune',
    walk: 2.5, back: 2.1, run: 6.6, jv: 14.8, jx: 3.6, dmg: 1.12, weight: 1.22,
    blurb: '히스타민 과립을 두른 중장갑 그래플러. 과립 폭발과 내리꽂기가 강력해요.'
  },
  pl: {
    key: 'pl', name: '말라리아 원충', en: 'PLASMODIUM', col: '#e04a5a', col2: '#ffd0d6', hp: 950, hw: 38, side: 'pathogen', reachP: 1.15,
    walk: 3.6, back: 3.0, run: 9.0, jv: 16.6, jx: 4.6, dmg: 1.0, weight: 0.92,
    blurb: '낫을 든 기습형 원충. 적혈구에 숨듯 사라졌다가 하단과 낫 던지기로 파고들어요.'
  }
};
const CHARS = ['nk', 'tc', 'ne', 'mp', 'bc', 'dc', 'eo', 'mc', 'cv', 'fl', 'hv', 'ms', 'eb', 'ec', 'sa', 'pl'];
const RIVAL = { nk: 'cv', cv: 'nk', tc: 'fl', fl: 'tc', ne: 'hv', hv: 'ne', mp: 'ms', ms: 'mp', bc: 'eb', eb: 'bc', dc: 'ec', ec: 'dc', eo: 'sa', sa: 'eo', mc: 'pl', pl: 'mc' };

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
  cvRush: { ko: '초필살 팬데믹 러시', cmd: 'qcb2', btn: 'K', seq: [[F(4, 1), 12], [F(4, 3), 34], [F(5, 4), 14]], rush: 1, hyper: 1, dmg: 0, lv: 'mid', inv: [0, 14] },
  // ── 대식세포 ──
  mpReach: { ko: '위족 뻗기', cmd: 'qcf', btn: 'P', seq: [[F(4, 12), 8], [F(6, 10), 12], [F(6, 10), 12], [F(5, 4), 8]], act: [1], box: [30, 300, 110, 200], dmg: 78, lv: 'mid', hs: 20, bs: 16, push: 10, special: 1, fx: 'pseudo' },
  mpDP: { ko: '리소좀 어퍼', cmd: 'dp', btn: 'P', seq: [[F(4, 10), 4], [F(5, 3), 20], [F(5, 4), 16]], act: [1], box: [-20, 130, 40, 280], dmg: 100, lv: 'mid', hs: 24, bs: 18, push: 4, launch: [2.5, 14], inv: [0, 9], special: 1, fx: 'rise' },
  mpCharge: { ko: '위족 태클', cmd: 'qcb', btn: 'K', seq: [[F(4, 1), 9], [F(4, 3), 6], [F(6, 7), 16], [F(4, 1), 12]], act: [2], box: [10, 140, 40, 200], dmg: 92, lv: 'mid', hs: 22, bs: 17, push: 10, launch: [5, 8], move: { segs: [1, 2], vx: [8, 10] }, special: 1, fx: 'charge' },
  mpGrab: { ko: '대식 작용 (커맨드 잡기)', cmd: 'hcb', btn: 'P', seq: [[F(6, 1), 8], [F(6, 1), 16]], lv: 'throw', grabAt: 6, cmdGrab: 1, grabHit: 'mpGrabHit', special: 1, grabRange: 20 },
  mpGrabHit: { ko: '대식 작용', seq: [[F(6, 2), 14], [F(6, 9), 12], [F(6, 3), 22]], dmg: 190, lv: 'throw', cg: 1, gfx: 'engulf' },
  mpHy: { ko: '초필살 리소좀 대폭발', cmd: 'qcf2', btn: 'P', seq: [[F(4, 12), 12], [F(6, 11), 40], [F(6, 12), 16]], act: [1], box: [-180, 240, 0, 280], dmg: 36, hits: 7, every: 5, lv: 'mid', hs: 26, bs: 14, push: 2, launchLast: [5, 11], hyper: 1, fx: 'burst' },
  mpRush: { ko: '초필살 탐식 러시', cmd: 'qcb2', btn: 'K', seq: [[F(4, 1), 12], [F(4, 3), 34], [F(5, 4), 14]], rush: 1, hyper: 1, dmg: 0, lv: 'mid', inv: [0, 14] },
  // ── MRSA ──
  msProj: { ko: '포도알 투척', cmd: 'qcf', btn: 'P', seq: [[F(6, 9), 10], [F(5, 2), 14], [F(5, 4), 10]], proj: { at: 1, kind: 'grape', v: [5, 7.5], dmg: 84, r: 30 }, special: 1 },
  msDP: { ko: '내성 어퍼', cmd: 'dp', btn: 'P', seq: [[F(4, 10), 4], [F(5, 3), 20], [F(5, 4), 15]], act: [1], box: [-20, 120, 40, 270], dmg: 96, lv: 'mid', hs: 24, bs: 17, push: 4, launch: [2.5, 13.5], inv: [0, 9], special: 1, fx: 'rise' },
  msQuake: { ko: '지면 강타 (하단 충격파)', cmd: 'qcb', btn: 'K', seq: [[F(6, 9), 12], [F(6, 10), 18], [F(4, 1), 10]], proj: { at: 1, kind: 'quake', v: [6, 8.5], dmg: 70, y: 18, r: 26, lv: 'low' }, special: 1, quake: 1 },
  msGrab: { ko: '독소 베어허그 (커맨드 잡기)', cmd: 'hcb', btn: 'P', seq: [[F(6, 1), 8], [F(6, 1), 16]], lv: 'throw', grabAt: 6, cmdGrab: 1, grabHit: 'msGrabHit', special: 1 },
  msGrabHit: { ko: '독소 베어허그', seq: [[F(6, 2), 14], [F(6, 11), 12], [F(6, 3), 22]], dmg: 175, lv: 'throw', cg: 1, gfx: 'toxin' },
  msHy: { ko: '초필살 메티실린 내성 폭주', cmd: 'qcf2', btn: 'P', seq: [[F(4, 12), 12], [F(6, 11), 40], [F(6, 12), 16]], act: [1], box: [-200, 230, 0, 270], dmg: 35, hits: 7, every: 5, lv: 'mid', hs: 26, bs: 14, push: 2, launchLast: [5, 11], hyper: 1, fx: 'grapes', move: { segs: [1], vx: [2.5, 2.5] } },
  msRush: { ko: '초필살 군집 러시', cmd: 'qcb2', btn: 'K', seq: [[F(4, 1), 12], [F(4, 3), 34], [F(5, 4), 14]], rush: 1, hyper: 1, dmg: 0, lv: 'mid', inv: [0, 14] },
  // ── B세포 ──
  bcProj: { ko: '항체 탄환', cmd: 'qcf', btn: 'P', seq: [[F(4, 12), 6], [F(6, 10), 14], [F(6, 12), 8]], proj: { at: 1, kind: 'antibody', v: [8, 11.5], dmg: 64, r: 22 }, special: 1 },
  bcDP: { ko: '면역 상승 차기', cmd: 'dp', btn: 'P', seq: [[F(4, 10), 3], [F(5, 7), 22], [F(6, 6), 999]], act: [1], box: [-10, 120, 40, 260], dmg: 90, lv: 'mid', hs: 24, bs: 16, push: 4, launch: [3, 14], inv: [0, 8], dp: { vy: [12, 15], vx: [2.5, 3.5] }, special: 1, fx: 'rise' },
  bcVolley: { ko: '항체 산탄 (3발)', cmd: 'hcb', btn: 'P', seq: [[F(4, 12), 10], [F(6, 11), 22], [F(6, 12), 12]], proj: { at: 1, kind: 'antibody', v: [7, 9], dmg: 34, count: 3, every: 6, r: 18 }, special: 1 },
  bcKick: { ko: '형질세포 회전 차기', cmd: 'qcb', btn: 'K', seq: [[F(4, 1), 5], [F(4, 3), 6], [F(5, 7), 16], [F(5, 8), 12]], act: [2], box: [10, 160, 90, 200], dmg: 26, hits: 3, every: 5, lv: 'mid', hs: 22, bs: 13, push: 2, launchLast: [3.5, 9], move: { segs: [1, 2], vx: [7.5, 9.5] }, special: 1, fx: 'spin' },
  bcHy: { ko: '초필살 항체 폭풍', cmd: 'qcf2', btn: 'P', seq: [[F(4, 12), 12], [F(6, 11), 40], [F(6, 12), 16]], act: [1], box: [40, 760, 80, 190], dmg: 33, hits: 7, every: 5, lv: 'mid', hs: 26, bs: 14, push: 2, launchLast: [5, 11], hyper: 1, fx: 'beam' },
  bcRush: { ko: '초필살 클론 선택 러시', cmd: 'qcb2', btn: 'K', seq: [[F(4, 1), 12], [F(4, 3), 34], [F(5, 4), 14]], rush: 1, hyper: 1, dmg: 0, lv: 'mid', inv: [0, 14] },
  // ── 에볼라 ──
  ebWhip: { ko: '출혈 채찍', cmd: 'qcf', btn: 'P', seq: [[F(6, 9), 9], [F(6, 10), 12], [F(6, 10), 10], [F(5, 4), 8]], act: [1], box: [40, 320, 120, 190], dmg: 74, lv: 'mid', hs: 20, bs: 15, push: 8, special: 1, fx: 'whip' },
  ebDP: { ko: '채찍 회오리', cmd: 'dp', btn: 'P', seq: [[F(4, 10), 4], [F(6, 9), 22], [F(6, 12), 14]], act: [1], box: [-90, 150, 120, 320], dmg: 90, lv: 'mid', hs: 24, bs: 16, push: 3, launch: [2.5, 13], inv: [0, 9], special: 1, fx: 'whirl' },
  ebLow: { ko: '채찍 하단 휘감기 (하단)', cmd: 'qcb', btn: 'K', seq: [[F(4, 10), 8], [F(5, 11), 10], [F(5, 12), 14]], act: [1], box: [30, 290, 0, 55], dmg: 72, lv: 'low', hs: 22, bs: 15, push: 6, launch: [2.5, 6], sweep: 1, special: 1, fx: 'whipLow' },
  ebGrab: { ko: '채찍 끌어당기기 (커맨드 잡기)', cmd: 'hcb', btn: 'P', seq: [[F(6, 10), 10], [F(6, 10), 16]], lv: 'throw', grabAt: 7, cmdGrab: 1, grabHit: 'ebGrabHit', special: 1, grabRange: 170, pull: 1 },
  ebGrabHit: { ko: '출혈열 낙인', seq: [[F(6, 2), 14], [F(6, 9), 10], [F(6, 3), 22]], dmg: 160, lv: 'throw', cg: 1, gfx: 'blood' },
  ebHy: { ko: '초필살 출혈열 난무', cmd: 'qcf2', btn: 'P', seq: [[F(4, 12), 12], [F(6, 9), 10], [F(6, 10), 26], [F(6, 11), 16]], act: [1, 2], box: [0, 300, 30, 240], dmg: 30, hits: 8, every: 4, lv: 'mid', hs: 26, bs: 14, push: 1, launchLast: [5, 12], hyper: 1, fx: 'slash', move: { segs: [1, 2], vx: [5, 5] } },
  ebRush: { ko: '초필살 감염 러시', cmd: 'qcb2', btn: 'K', seq: [[F(4, 1), 12], [F(4, 3), 34], [F(5, 4), 14]], rush: 1, hyper: 1, dmg: 0, lv: 'mid', inv: [0, 14] },
  // ── 수지상세포 ──
  dcProj: { ko: '항원 탐지 파동', cmd: 'qcf', btn: 'P', seq: [[F(4, 12), 6], [F(6, 10), 14], [F(6, 12), 9]], proj: { at: 1, kind: 'antigen', v: [6.5, 9.5], dmg: 66, r: 26 }, special: 1 },
  dcDP: { ko: '돌기 상승 할퀴기', cmd: 'dp', btn: 'P', seq: [[F(4, 10), 3], [F(5, 3), 22], [F(6, 6), 999]], act: [1], box: [-10, 115, 30, 255], dmg: 92, lv: 'mid', hs: 24, bs: 17, push: 4, launch: [3, 14], inv: [0, 8], dp: { vy: [12.5, 15.5], vx: [2.5, 3.5] }, special: 1, fx: 'claw' },
  dcClaw: { ko: '돌기 연속 할퀴기', cmd: 'qcb', btn: 'K', seq: [[F(4, 1), 5], [F(4, 3), 5], [F(6, 9), 16], [F(6, 10), 11]], act: [2], box: [10, 160, 70, 210], dmg: 25, hits: 4, every: 4, lv: 'mid', hs: 20, bs: 12, push: 2, launchLast: [3.5, 9], move: { segs: [1, 2], vx: [9, 11] }, special: 1, fx: 'claw' },
  dcOver: { ko: '포획 도약 내려치기 (중단)', cmd: 'hcb', btn: 'P', seq: [[F(6, 5), 6], [F(6, 6), 12], [F(6, 7), 10], [F(6, 8), 10]], act: [2], box: [0, 140, 30, 230], dmg: 82, lv: 'over', hs: 22, bs: 14, push: 6, move: { segs: [0, 1, 2], vx: [5, 7] }, hop: 1, special: 1, fx: 'claw' },
  dcHy: { ko: '초필살 항원 제시 폭풍', cmd: 'qcf2', btn: 'P', seq: [[F(4, 12), 12], [F(6, 11), 34], [F(6, 12), 14]], proj: { at: 1, kind: 'antigen', v: [10, 10], dmg: 44, count: 6, every: 5, r: 22 }, hyper: 1 },
  dcRush: { ko: '초필살 림프절 소환 러시', cmd: 'qcb2', btn: 'K', seq: [[F(4, 1), 10], [F(4, 3), 34], [F(5, 4), 14]], rush: 1, hyper: 1, dmg: 0, lv: 'mid', inv: [0, 14] },
  // ── 대장균 O157 ──
  ecProj: { ko: '시가 독소 구체', cmd: 'qcf', btn: 'P', seq: [[F(4, 12), 8], [F(6, 10), 16], [F(6, 12), 10]], proj: { at: 1, kind: 'toxin', v: [4.5, 6.5], dmg: 80, r: 30 }, special: 1 },
  ecDP: { ko: '편모 회전 차기', cmd: 'dp', btn: 'P', seq: [[F(4, 10), 3], [F(5, 7), 22], [F(6, 6), 999]], act: [1], box: [-20, 130, 40, 260], dmg: 90, lv: 'mid', hs: 24, bs: 16, push: 4, launch: [3, 14], inv: [0, 7], dp: { vy: [12, 15], vx: [2.5, 3.5] }, special: 1, fx: 'rise' },
  ecKick: { ko: '편모 질주 연속 차기', cmd: 'qcb', btn: 'K', seq: [[F(4, 1), 5], [F(4, 3), 5], [F(6, 9), 16], [F(5, 8), 11]], act: [2], box: [10, 165, 60, 200], dmg: 25, hits: 4, every: 4, lv: 'mid', hs: 20, bs: 12, push: 2, launchLast: [3.5, 9], move: { segs: [1, 2], vx: [10, 12] }, special: 1, fx: 'flagella' },
  ecSlide: { ko: '독소 슬라이딩 (하단)', cmd: 'hcb', btn: 'P', seq: [[F(4, 10), 6], [F(5, 11), 12], [F(5, 12), 14]], act: [1], box: [20, 170, 0, 55], dmg: 76, lv: 'low', hs: 22, bs: 15, push: 6, launch: [2.5, 6], sweep: 1, move: { segs: [0, 1], vx: [8, 10] }, special: 1, fx: 'toxinTrail' },
  ecHy: { ko: '초필살 용혈 독소 폭풍', cmd: 'qcf2', btn: 'P', seq: [[F(4, 12), 12], [F(6, 11), 40], [F(6, 12), 16]], act: [1], box: [-200, 230, 0, 260], dmg: 34, hits: 7, every: 5, lv: 'mid', hs: 26, bs: 14, push: 2, launchLast: [5, 11], hyper: 1, fx: 'vortex' },
  ecRush: { ko: '초필살 편모 러시', cmd: 'qcb2', btn: 'K', seq: [[F(4, 1), 10], [F(4, 3), 34], [F(5, 4), 14]], rush: 1, hyper: 1, dmg: 0, lv: 'mid', inv: [0, 14] },
  // ── 호산구 ──
  eoProj: { ko: '과립 창 투사', cmd: 'qcf', btn: 'P', seq: [[F(4, 12), 7], [F(6, 10), 14], [F(6, 12), 9]], proj: { at: 1, kind: 'granule', v: [7.5, 10.5], dmg: 66, r: 24 }, special: 1 },
  eoDP: { ko: '창 올려 베기', cmd: 'dp', btn: 'P', seq: [[F(4, 10), 3], [F(6, 11), 22], [F(6, 6), 999]], act: [1], box: [-30, 150, 40, 300], dmg: 94, lv: 'mid', hs: 24, bs: 17, push: 4, launch: [3, 14], inv: [0, 8], dp: { vy: [11.5, 14.5], vx: [2.5, 3.5] }, special: 1, fx: 'rise' },
  eoThrust: { ko: '관통 찌르기', cmd: 'qcb', btn: 'K', seq: [[F(4, 1), 7], [F(4, 3), 8], [F(6, 10), 14], [F(6, 12), 12]], act: [2], box: [10, 240, 100, 180], dmg: 88, lv: 'mid', hs: 22, bs: 16, push: 9, launch: [5, 7], move: { segs: [1, 2], vx: [9.5, 12] }, special: 1, fx: 'charge' },
  eoOver: { ko: '창 내려찍기 (중단)', cmd: 'hcb', btn: 'P', seq: [[F(6, 11), 14], [F(5, 2), 7], [F(5, 4), 14]], act: [1], box: [10, 230, 20, 260], dmg: 90, lv: 'over', hs: 24, bs: 15, push: 7, special: 1, move: { segs: [1], vx: [3, 4.5] }, sw: 1 },
  eoHy: { ko: '초필살 과립 폭우 찌르기', cmd: 'qcf2', btn: 'P', seq: [[F(4, 12), 12], [F(4, 3), 10], [F(6, 10), 26], [F(6, 12), 16]], act: [1, 2], box: [0, 260, 60, 220], dmg: 29, hits: 9, every: 4, lv: 'mid', hs: 26, bs: 14, push: 1, launchLast: [5, 12], hyper: 1, fx: 'spears', move: { segs: [1, 2], vx: [7, 7] } },
  eoRush: { ko: '초필살 기생충 사냥 러시', cmd: 'qcb2', btn: 'K', seq: [[F(4, 1), 12], [F(4, 3), 34], [F(5, 4), 14]], rush: 1, hyper: 1, dmg: 0, lv: 'mid', inv: [0, 14] },
  // ── 살모넬라 ──
  saProj: { ko: '독침 사출', cmd: 'qcf', btn: 'P', seq: [[F(6, 9), 5], [F(6, 10), 12], [F(6, 12), 8]], proj: { at: 1, kind: 'needle', v: [10, 13.5], dmg: 56, r: 18 }, special: 1 },
  saDP: { ko: '편모 회오리 상승', cmd: 'dp', btn: 'P', seq: [[F(4, 10), 3], [F(6, 11), 22], [F(6, 6), 999]], act: [1], box: [-30, 125, 40, 265], dmg: 86, lv: 'mid', hs: 24, bs: 16, push: 4, launch: [3, 14], inv: [0, 7], dp: { vy: [12.5, 15.5], vx: [2.5, 3.5] }, special: 1, fx: 'flagella' },
  saDash: { ko: '고속 돌진 찌르기', cmd: 'qcb', btn: 'K', seq: [[F(4, 1), 5], [F(4, 3), 5], [F(6, 10), 16], [F(6, 12), 11]], act: [2], box: [10, 190, 80, 190], dmg: 25, hits: 4, every: 4, lv: 'mid', hs: 20, bs: 12, push: 2, launchLast: [3.5, 9], move: { segs: [1, 2], vx: [11, 13.5] }, special: 1, fx: 'charge' },
  saTele: { ko: '편모 교란 질주 (뒤로 돌기)', cmd: 'hcb', btn: 'P', seq: [[F(4, 5), 6], [F(4, 6), 9], [F(5, 2), 12], [F(5, 4), 12]], act: [2], box: [0, 160, 80, 200], dmg: 58, lv: 'mid', hs: 22, bs: 14, push: 6, tele: 1, inv: [0, 16], special: 1 },
  saHy: { ko: '초필살 장티푸스 난무', cmd: 'qcf2', btn: 'P', seq: [[F(4, 12), 12], [F(4, 3), 10], [F(6, 10), 26], [F(6, 11), 16]], act: [1, 2], box: [0, 200, 30, 230], dmg: 28, hits: 9, every: 4, lv: 'mid', hs: 26, bs: 14, push: 1, launchLast: [5, 12], hyper: 1, fx: 'slash', move: { segs: [1, 2], vx: [9, 9] } },
  saRush: { ko: '초필살 식중독 러시', cmd: 'qcb2', btn: 'K', seq: [[F(4, 1), 10], [F(4, 3), 34], [F(5, 4), 14]], rush: 1, hyper: 1, dmg: 0, lv: 'mid', inv: [0, 14] },
  // ── 비만세포 ──
  mcProj: { ko: '히스타민 과립탄', cmd: 'qcf', btn: 'P', seq: [[F(4, 12), 9], [F(6, 10), 16], [F(6, 12), 10]], proj: { at: 1, kind: 'histamine', v: [5, 7], dmg: 82, r: 32 }, special: 1 },
  mcDP: { ko: '과립 폭발 어퍼', cmd: 'dp', btn: 'P', seq: [[F(4, 10), 4], [F(6, 9), 18], [F(6, 12), 14]], act: [1], box: [-70, 120, 110, 300], dmg: 96, lv: 'mid', hs: 24, bs: 16, push: 3, launch: [2.5, 13], inv: [0, 10], special: 1, fx: 'crown' },
  mcCharge: { ko: '장갑 돌진', cmd: 'qcb', btn: 'K', seq: [[F(4, 1), 8], [F(4, 3), 6], [F(4, 4), 16], [F(4, 1), 12]], act: [2], box: [10, 130, 40, 210], dmg: 92, lv: 'mid', hs: 22, bs: 17, push: 10, launch: [5, 8], move: { segs: [1, 2], vx: [8, 10.5] }, special: 1, fx: 'charge' },
  mcGrab: { ko: '탈과립 파일드라이버 (커맨드 잡기)', cmd: 'hcb', btn: 'P', seq: [[F(6, 1), 8], [F(6, 1), 16]], lv: 'throw', grabAt: 6, cmdGrab: 1, grabHit: 'mcGrabHit', special: 1 },
  mcGrabHit: { ko: '탈과립 파일드라이버', seq: [[F(6, 2), 14], [F(6, 9), 12], [F(6, 3), 22]], dmg: 185, lv: 'throw', cg: 1, gfx: 'histamine' },
  mcHy: { ko: '초필살 아나필락시스', cmd: 'qcf2', btn: 'P', seq: [[F(4, 12), 12], [F(6, 11), 40], [F(6, 12), 16]], act: [1], box: [-220, 240, 0, 280], dmg: 36, hits: 7, every: 5, lv: 'mid', hs: 26, bs: 14, push: 2, launchLast: [5, 11], hyper: 1, fx: 'burst' },
  mcRush: { ko: '초필살 과립 러시', cmd: 'qcb2', btn: 'K', seq: [[F(4, 1), 12], [F(4, 3), 34], [F(5, 4), 14]], rush: 1, hyper: 1, dmg: 0, lv: 'mid', inv: [0, 14] },
  // ── 말라리아 원충 ──
  plProj: { ko: '포자 낫 투척', cmd: 'qcf', btn: 'P', seq: [[F(6, 9), 6], [F(6, 10), 12], [F(6, 12), 8]], proj: { at: 1, kind: 'sickle', v: [8.5, 11.5], dmg: 62, r: 24 }, special: 1 },
  plDP: { ko: '낫 회전 상승', cmd: 'dp', btn: 'P', seq: [[F(4, 10), 3], [F(6, 11), 22], [F(6, 6), 999]], act: [1], box: [-30, 125, 40, 265], dmg: 88, lv: 'mid', hs: 24, bs: 16, push: 4, launch: [3, 14], inv: [0, 7], dp: { vy: [12, 15], vx: [2.5, 3.5] }, special: 1, fx: 'rise' },
  plDash: { ko: '분열 질주 베기', cmd: 'qcb', btn: 'K', seq: [[F(4, 1), 5], [F(4, 3), 5], [F(6, 10), 16], [F(6, 12), 11]], act: [2], box: [10, 170, 60, 200], dmg: 26, hits: 3, every: 5, lv: 'mid', hs: 20, bs: 12, push: 2, launchLast: [3.5, 9], move: { segs: [1, 2], vx: [10, 12.5] }, special: 1, fx: 'charge' },
  plLow: { ko: '적혈구 잠입 (하단)', cmd: 'hcb', btn: 'P', seq: [[F(4, 10), 8], [F(5, 11), 8], [F(5, 12), 14]], act: [1], box: [20, 190, 0, 60], dmg: 80, lv: 'low', hs: 22, bs: 15, push: 6, launch: [2.5, 6], sweep: 1, move: { segs: [0, 1], vx: [7, 9] }, inv: [0, 6], stealth: 1, special: 1 },
  plHy: { ko: '초필살 적혈구 파열', cmd: 'qcf2', btn: 'P', seq: [[F(4, 12), 12], [F(4, 3), 10], [F(6, 10), 26], [F(6, 11), 16]], act: [1, 2], box: [0, 190, 30, 230], dmg: 28, hits: 9, every: 4, lv: 'mid', hs: 26, bs: 14, push: 1, launchLast: [5, 12], hyper: 1, fx: 'cells', move: { segs: [1, 2], vx: [8.5, 8.5] } },
  plRush: { ko: '초필살 열원충 러시', cmd: 'qcb2', btn: 'K', seq: [[F(4, 1), 10], [F(4, 3), 34], [F(5, 4), 14]], rush: 1, hyper: 1, dmg: 0, lv: 'mid', inv: [0, 14] }
};
for (const k in MV) { const m = MV[k]; m.id = k; m.st = []; let t = 0; for (const s of m.seq) { m.st.push(t); t += s[1]; } m.total = t; }
const CMDS = { nk: ['nkHy', 'nkRush', 'nkDP', 'nkProj', 'nkKick'], cv: ['cvHy', 'cvRush', 'cvGrab', 'cvDP', 'cvProj', 'cvCharge'], tc: ['tcHy', 'tcRush', 'tcOver', 'tcDP', 'tcProj', 'tcThrust'], fl: ['flHy', 'flRush', 'flTele', 'flDP', 'flProj', 'flKick'], ne: ['neHy', 'neRush', 'neGrab', 'neDP', 'neProj', 'neBash'], hv: ['hvHy', 'hvRush', 'hvLow', 'hvDP', 'hvProj', 'hvDash'],
  mp: ['mpHy', 'mpRush', 'mpGrab', 'mpDP', 'mpReach', 'mpCharge'], ms: ['msHy', 'msRush', 'msGrab', 'msDP', 'msProj', 'msQuake'], bc: ['bcHy', 'bcRush', 'bcVolley', 'bcDP', 'bcProj', 'bcKick'], eb: ['ebHy', 'ebRush', 'ebGrab', 'ebDP', 'ebWhip', 'ebLow'], dc: ['dcHy', 'dcRush', 'dcOver', 'dcDP', 'dcProj', 'dcClaw'],
  ec: ['ecHy', 'ecRush', 'ecSlide', 'ecDP', 'ecProj', 'ecKick'], eo: ['eoHy', 'eoRush', 'eoOver', 'eoDP', 'eoProj', 'eoThrust'], sa: ['saHy', 'saRush', 'saTele', 'saDP', 'saProj', 'saDash'], mc: ['mcHy', 'mcRush', 'mcGrab', 'mcDP', 'mcProj', 'mcCharge'], pl: ['plHy', 'plRush', 'plLow', 'plDP', 'plProj', 'plDash'] };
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
const IMG = {}, ALT = {}; for (const c of CHARS) { IMG[c] = []; ALT[c] = []; }
/* UI 키트·배경·캐릭터 그림은 필요할 때 불러온다 */
const UI = window.BF_UI || {}, STAGES = window.BF_STAGES || [];
const SHEET = { 'hud.webp': [2048, 920], 'cards.webp': [1312, 404], 'icons.webp': [1040, 260] };
const UIIMG = {};
const ASSET = (document.querySelector('meta[name=bf-assets]') || {}).content || 'bio-fighters/img/';
const ROOT = ASSET.replace(/img\/?$/, '');
function loadImg(src) { return new Promise((res, rej) => { const im = new Image(); im.decoding = 'async'; im.onload = () => res(im); im.onerror = () => rej(src); im.src = src; }); }
function loadUI(prog) { let n = 0; const L = Object.keys(SHEET); return Promise.all(L.map((k) => loadImg(ROOT + 'ui/' + k).then((im) => { UIIMG[k] = im; prog && prog(++n / L.length); }))); }
function uiOk() { return !!UIIMG['hud.webp']; }
function drawUI(g, name, x, y, w, h, flip) {
  const u = UI[name]; if (!u) return false; const im = UIIMG[u[0]]; if (!im) return false;
  if (w == null) { w = u[3]; h = u[4]; } else if (h == null) h = w * u[4] / u[3];
  if (flip) { g.save(); g.translate(x + w, y); g.scale(-1, 1); g.drawImage(im, u[1], u[2], u[3], u[4], 0, 0, w, h); g.restore(); }
  else g.drawImage(im, u[1], u[2], u[3], u[4], x, y, w, h);
  return true;
}
// CSS 스프라이트 (크기는 CSS가 정하고 비율만 맞춘다)
function spr(el, name) {
  const u = UI[name]; if (!u) return el; const S = SHEET[u[0]];
  el.style.backgroundImage = 'url("' + ROOT + 'ui/' + u[0] + '")';
  el.style.backgroundSize = (S[0] / u[3] * 100) + '% ' + (S[1] / u[4] * 100) + '%';
  el.style.backgroundPosition = (S[0] === u[3] ? 0 : u[1] / (S[0] - u[3]) * 100) + '% ' + (S[1] === u[4] ? 0 : u[2] / (S[1] - u[4]) * 100) + '%';
  el.style.aspectRatio = u[3] + ' / ' + u[4];
  return el;
}
const charLoad = {};
function charReady(c) { return IMG[c].length === A[c].pages.length && IMG[c].every(Boolean); }
function loadChar(c, prog) {
  if (charLoad[c]) return charLoad[c];
  return (charLoad[c] = Promise.all(A[c].pages.map((p, i) => loadImg(ASSET + p[0]).then((im) => { IMG[c][i] = im; if (prog) prog(); }))).catch((e) => { delete charLoad[c]; throw e; }));
}
/* VFX 마스터 팩 (그림 이펙트) */
const VFX = window.BF_VFX || null, VIMG = []; let vfxP = null;
function loadVfx() { if (!VFX) return Promise.resolve(); return vfxP || (vfxP = Promise.all(VFX.pages.map((fn, i) => loadImg(ROOT + 'vfx/' + fn).then((im) => { VIMG[i] = im; }))).catch(() => { vfxP = null; })); }
function vfxOk() { return !!VFX && VIMG.length === VFX.pages.length && VIMG.every(Boolean); }
const vfxs = [];
// 캐릭터별 이펙트: ch 기 모으기, pj 날아가는 기술, ht 기술 적중, [시트, 묶음(0~2)]
const CVFX = {
  nk: { ch: ['07', 0], pj: ['07', 1], ht: ['07', 2] }, tc: { ch: ['07', 0], pj: ['11', 1], ht: ['07', 2] },
  ne: { ch: ['03', 0], pj: ['08', 1], ht: ['08', 2] }, mp: { ch: ['08', 0], pj: ['08', 0], ht: ['04', 0] },
  bc: { ch: ['09', 2], pj: ['09', 0], ht: ['09', 1] }, dc: { ch: ['10', 0], pj: ['10', 0], ht: ['10', 2] },
  eo: { ch: ['05', 0], pj: ['10', 1], ht: ['10', 2] }, mc: { ch: ['11', 0], pj: ['11', 0], ht: ['11', 2] },
  cv: { ch: ['12', 0], pj: ['12', 0], ht: ['12', 2] }, fl: { ch: ['12', 1], pj: ['12', 1], ht: ['12', 2] },
  hv: { ch: ['13', 1], pj: ['13', 1], ht: ['13', 2] }, ms: { ch: ['13', 0], pj: ['13', 0], ht: ['04', 0] },
  eb: { ch: ['14', 0], pj: ['14', 0], ht: ['14', 2] }, ec: { ch: ['15', 0], pj: ['15', 0], ht: ['15', 2] },
  sa: { ch: ['15', 1], pj: ['15', 1], ht: ['15', 2] }, pl: { ch: ['16', 0], pj: ['16', 0], ht: ['16', 1] }
};
function vfx(sheet, sub, x, y, o) {
  if (!vfxOk()) return false; o = o || {};
  const S = VFX.sheets[sheet]; if (!S) return false;
  const fr = Array.isArray(sub) ? sub : [sub * 4, sub * 4 + 1, sub * 4 + 2, sub * 4 + 3];
  vfxs.push({ S, fr, x, y, t: 0, per: o.per || Math.max(3, Math.round(60 / S.fps)), sc: o.sc || 1, sy: o.sy || 1, face: o.face || 1, rot: o.rot || 0, add: S.blend === 'additive', owner: o.owner, ox: o.ox || 0, oy: o.oy || 0, alpha: o.alpha || 1 });
  return true;
}
function cfx(c, key, x, y, o) { const v = CVFX[c] && CVFX[c][key]; return v ? vfx(v[0], v[1], x, y, o) : false; }
function hitVfx(f, cx, cy, big, special) {
  if (!vfxOk()) return false;
  if (special) { cfx(f.c, 'ht', cx, cy, { sc: big ? .85 : .7 }); vfx('02', 0, cx, cy, { sc: .45 }); }
  else if (big) { vfx('02', [4, 5, 6, 7, 8, 9], cx, cy, { sc: .6, per: 3 }); }
  else vfx('02', 0, cx, cy, { sc: .42 });
  return true;
}
function updateVfx() { for (let i = vfxs.length - 1; i >= 0; i--) { const e = vfxs[i]; if (++e.t >= e.fr.length * e.per) vfxs.splice(i, 1); } }
function drawVfx(g2) {
  for (const e of vfxs) {
    const f = e.S.f[e.fr[Math.min(e.fr.length - 1, Math.floor(e.t / e.per))]]; const im = VIMG[f[0]]; if (!im) continue;
    const ow = e.owner, x = (ow ? ow.x + e.ox * ow.face : e.x) - game.camL, y = GROUND - (ow ? ow.y + e.oy : e.y);
    const fade = e.t > (e.fr.length - 1) * e.per ? 1 - (e.t - (e.fr.length - 1) * e.per) / e.per : 1;
    g2.save(); g2.translate(x, y); if (e.rot) g2.rotate(e.rot * e.face); g2.scale(e.face * e.sc, e.sc * e.sy);
    g2.globalAlpha = e.alpha * Math.max(0, fade); if (e.add) g2.globalCompositeOperation = 'lighter';
    g2.drawImage(im, f[1], f[2], f[3], f[4], f[5], f[6], f[3], f[4]); g2.restore();
  }
}
const STG = { i: -1, fr: [] };
function loadStage(i) {
  if (STG.i === i && STG.fr[0]) return Promise.resolve();
  const s = STAGES[i]; if (!s) return Promise.resolve();
  STG.i = i; STG.fr = [];
  const pre = ROOT + 'stage/' + s.id + '_';
  return loadImg(pre + '01.webp').then((im) => {
    if (STG.i !== i) return; STG.fr[0] = im;
    for (let k = 2; k <= s.frames; k++) loadImg(pre + String(k).padStart(2, '0') + '.webp').then((m) => { if (STG.i === i) STG.fr[k - 1] = m; }).catch(() => {});
  }).catch(() => {});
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

/* 배경음악: 무대마다 다른 음계·빠르기로 즉석에서 연주 */
const BGM = { timer: null, pat: null, step: 0, next: 0, bus: null, mel: null, on: true };
const BGM_PAT = [
  { root: 45, sc: [0, 3, 5, 7, 10], bpm: 138, prog: [0, -4, -2, -5], lead: 'square' },
  { root: 50, sc: [0, 2, 3, 7, 9], bpm: 112, prog: [0, -2, -4, -7], lead: 'triangle' },
  { root: 43, sc: [0, 3, 5, 6, 7, 10], bpm: 126, prog: [0, 3, -2, 5], lead: 'square' },
  { root: 47, sc: [0, 1, 5, 7, 8], bpm: 120, prog: [0, 1, -4, -5], lead: 'sawtooth' },
  { root: 40, sc: [0, 3, 5, 7, 10], bpm: 148, prog: [0, 0, -2, -4], lead: 'sawtooth' }
];
const midi = (n) => 440 * Math.pow(2, (n - 69) / 12);
function bgmNote(n, t, dur, type, vol) {
  const c = SND.ctx, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(midi(n), t);
  g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(vol, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  o.connect(g).connect(BGM.bus); o.start(t); o.stop(t + dur + .03);
}
function bgmStart(i) {
  bgmStop(); if (!SND.on || !BGM.on) return; const c = actx(); if (!c) return;
  const P = BGM_PAT[((i % 5) + 5) % 5]; BGM.pat = P; BGM.step = 0; BGM.next = c.currentTime + .15; BGM.idx = i;
  BGM.bus = c.createGain(); BGM.bus.gain.value = .5 * SND.vol; BGM.bus.connect(c.destination);
  let sd = 7 + i * 31; const r = () => (sd = (sd * 9301 + 49297) % 233280) / 233280;
  BGM.mel = Array.from({ length: 32 }, (_, k) => (k % 8 === 0 || r() < .55) ? P.sc[Math.floor(r() * P.sc.length)] + (r() < .25 ? 12 : 0) : null);
  BGM.timer = setInterval(bgmTick, 50);
}
function bgmTick() {
  const c = SND.ctx, P = BGM.pat; if (!c || !P) return;
  if (!game || game.paused || screen !== 'play') { BGM.next = c.currentTime + .1; return; }
  const sp = 60 / P.bpm / 4;
  while (BGM.next < c.currentTime + .2) {
    const s = BGM.step % 64, t = BGM.next, ch = P.prog[Math.floor(s / 16)];
    if (s % 4 === 0) bgmNote(P.root + ch - 12, t, sp * 3.2, 'triangle', .3);
    if (s % 4 === 2) bgmNote(P.root + ch, t, sp * 1.2, 'triangle', .12);
    if (s % 2 === 0) { const m = BGM.mel[(s / 2 + (s >= 32 ? 3 : 0)) % 32]; if (m != null) bgmNote(P.root + 24 + m + (ch > 2 ? 0 : 0), t, sp * 1.7, P.lead, .045); }
    if (s % 16 === 8 || s % 16 === 0) noise(.05, .1, 120, t - c.currentTime);
    if (s % 2 === 1) noise(.025, .035, 7000, t - c.currentTime);
    BGM.next += sp; BGM.step++;
  }
}
function bgmStop() {
  if (BGM.timer) clearInterval(BGM.timer); BGM.timer = null; BGM.pat = null;
  if (BGM.bus && SND.ctx) { try { BGM.bus.gain.setTargetAtTime(0, SND.ctx.currentTime, .05); } catch (e) { /* 무시 */ } } BGM.bus = null;
}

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
  else if (id === 'max') { f.power -= 100; gain(f, 0); f.maxT = 600; sfx.max(); if (!vfxOk()) addFx('ring', f.x, 110, { col: f.ch.col, life: 30, r: 40 }); }
  else if (id === 'gc') { f.power -= 100; gain(f, 0); sfx.max(); }
  else if (m.box) sfx.whiff();
  if (m.cmd && game.mode === 'train' && f.side === 'p1') game.cmdShow = { txt: CMD_TXT[m.cmd] + ' + ' + (m.btn === 'P' ? 'A/C' : 'B/D'), name: m.ko, t: 90 };
  if (m.special || m.hyper) sfx.cmd();
  if (vfxOk()) {
    if (m.hyper) { vfx('05', [4, 5, 6, 7, 8, 9], 0, 0, { owner: f, oy: 120, sc: 1.1, per: 5 }); cfx(f.c, 'ch', 0, 0, { owner: f, ox: 60, oy: 140, sc: .9 }); }
    else if (m.special) cfx(f.c, 'ch', 0, 0, { owner: f, ox: 64, oy: 140, sc: .6, face: f.face });
    else if (id === 'max') { vfx('05', [4, 5, 6, 7, 8, 9, 10, 11], 0, 0, { owner: f, oy: 120, sc: 1.2, per: 5 }); vfx('05', 0, 0, 0, { owner: f, oy: 30, sc: 1 }); }
    else if (id === 'gc') vfx('03', 1, 0, 0, { owner: f, ox: 40, oy: 110, sc: .7 });
  }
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
      if (dashF) { setState(f, 'run'); f.vx = f.ch.run * f.face; if (!vfx('01', 0, f.x - 20 * f.face, 34, { sc: .6, face: f.face })) addFx('dust', f.x - 30 * f.face, 0, { life: 14 }); break; }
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
      if (f.y <= 0 && f.vy <= 0 && f.t > 2) { f.y = 0; f.vy = 0; f.vx *= .3; setState(f, 'bounce'); sfx.land(); if (!vfx('04', [0, 1, 2, 3, 4, 5, 6, 7], f.x, 46, { sc: .85, per: 4 })) addFx('dust', f.x, 0, { life: 18, big: 1 }); game.shake = Math.max(game.shake, 6); }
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
      if (f.st === 'air' || (f.st === 'move' && f.mv && (f.mv.air || f.mv.id === 'bstep' || f.mv.dp))) { setState(f, 'land'); f.mv = null; f.vx = 0; f.vy = 0; sfx.land(); vfx('01', 1, f.x, 18, { sc: .55 }); }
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
  if (m.hop && f.mt === 1) { f.vy = 10.5; f.y = .1; }
  if (m.proj && si === m.proj.at) {
    const pc = m.proj.count || 1, t = f.mt - m.st[si];
    if (f.shot < pc && t >= f.shot * (m.proj.every || 1)) { f.shot++; fireShot(f, m.proj, pc > 1 ? (f.shot % 3 - 1) * 26 : 0); }
  }
  if (m.tele && si === 1 && f.mt === m.st[1]) {
    // 상대 뒤로 순간이동 (자리 바뀜)
    const side = o.x >= f.x ? 1 : -1; if (!cfx(f.c, 'ch', f.x, 110, { sc: .8 })) addFx('ring', f.x, 110, { col: f.ch.col, life: 16, r: 30 });
    f.x = clamp(o.x + side * (f.ch.hw + o.ch.hw + 34), game.camL + 40, game.camR - 40);
    if (Math.abs(f.x - o.x) < f.ch.hw + o.ch.hw) f.x = o.x - side * (f.ch.hw + o.ch.hw + 34);
    f.face = o.x >= f.x ? 1 : -1; f.turnT = 0; f.y = 40; f.vy = 4; f.vx = 0; if (!cfx(f.c, 'ht', f.x, 130, { sc: .8 })) addFx('ring', f.x, 110, { col: f.ch.col, life: 16, r: 30 });
  }
  if (m.fx && (si === 1 || (m.fx === 'slash' && si === 2))) { if (vfxOk()) specialVfx(f, m); else specialFx(f, m); }
  else if (vfxOk() && m.box && si === (m.act ? m.act[0] : 1) && f.mt === m.st[si] && !m.proj) normalVfx(f, m);
  if (m.sw && si === 1 && f.mt === m.st[1]) addFx('swipe', f.x, 0, { owner: f, life: 9, kind: m.sw, box: m.box });
  if (m.lv === 'throw' && m.grabAt && !f.grabTried && f.mt >= m.grabAt) {
    f.grabTried = 1;
    const range = m.cmdGrab ? thrRange(f, o) + 22 + (m.grabRange || 0) : thrRange(f, o) + 6;
    if (m.pull) addFx('whip', f.x, 0, { owner: f, life: 10, len: range, y: 150, col: f.ch.col });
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
    else { o.hp = Math.max(1, o.hp - dmg); o.flash = 6; if (!hitVfx(f, o.x - 20 * f.face, cur[2] === 'B' ? 90 : 150, cur[2] === 'D' || cur[2] === 'C', cur[2] === 'D')) addFx('spark', o.x - 20 * f.face, cur[2] === 'B' ? 90 : 150, { big: cur[2] === 'D' || cur[2] === 'C', col: f.ch.col }); floatTxt.push({ x: o.x, y: 230, txt: String(dmg), t: 0, col: f.ch.col2 }); (cur[2] === 'C' || cur[2] === 'D') ? sfx.hitH() : sfx.hitL(); f.freeze = o.freeze = 4; game.shake = 4; }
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
  else { o.x = f.x + reach * f.face; o.y = si === 0 ? 60 : si === 1 ? 150 : 0; if (si === 1 && f.mt === f.mv.st[1]) { addFx('ring', f.x, 120, { col: f.ch.col, life: 18, r: 30 }); sfx.special(); if (f.mv.gfx) addFx('bubbles', o.x, 150, { col: f.ch.col, life: 30, n: 18, kind: f.mv.gfx }); } }
  const lastSeg = f.mv.seq.length - 1;
  if (si === lastSeg && f.mt >= f.mv.st[lastSeg] + 4 && !f.hitDone) {
    f.hitDone = 1; const dmg = Math.round(f.mv.dmg * f.ch.dmg * (f.maxT > 0 ? 1.25 : 1));
    o.st = 'hit'; o.holder = null; f.grabbed = null; o.y = Math.max(o.y, 1);
    let dir = f.face;
    if (id === 'thB') { o.x = f.x - reach * f.face; dir = -f.face; }
    applyDamage(f, o, dmg, { launch: [id === 'thB' ? 4 : 2.5, f.mv.cg ? 9 : 7], heavy: 1 }, o.x, 40, dir);
    f.combo = 1; f.comboDmg = dmg;
    game.shake = 12; if (!vfx('04', [0, 1, 2, 3, 4, 5, 6, 7], o.x, 46, { sc: .9, per: 4 })) addFx('spark', o.x, 40, { big: 1, col: '#fff' });
  }
}

/* 발사체 */
function fireShot(f, p, dy) {
  sfx.shot();
  shots.push({ owner: f, kind: p.kind, x: f.x + 95 * f.face, y: (p.y != null ? p.y : 140) + (dy || 0), vx: p.v[f.heavyV] * f.face, life: 220, lv: p.lv || 'mid', r: p.r || (p.kind === 'blade' ? 30 : p.kind === 'wave' ? 34 : p.kind === 'star' ? 18 : p.kind === 'net' ? 36 : p.kind === 'dagger' ? 20 : 26), dmg: Math.round(p.dmg * f.ch.dmg), t: 0 });
  if (p.kind === 'quake') { game.shake = Math.max(game.shake, 6); addFx('dust', f.x + 60 * f.face, 0, { life: 18, big: 1 }); }
}
function updateShots() {
  for (let i = shots.length - 1; i >= 0; i--) {
    const s = shots[i]; if (!s) continue; s.t++; s.x += s.vx; s.life--;
    if (s.t % (vfxOk() ? 5 : 2) === 0) addFx(s.kind === 'quake' ? 'dust' : 'trail', s.x - s.vx * 2, s.kind === 'quake' ? 0 : s.y, { life: 12, col: s.owner.ch.col });
    for (let j = shots.length - 1; j >= 0; j--) { const q = shots[j]; if (q !== s && q.owner !== s.owner && q.life > 0 && Math.abs(q.x - s.x) < 40) { if (!vfx('02', [4, 5, 6, 7, 8, 9], (q.x + s.x) / 2, s.y, { sc: .7, per: 3 })) addFx('spark', (q.x + s.x) / 2, s.y, { big: 1 }); s.life = 0; q.life = 0; } }
    const o = opp(s.owner);
    if (s.life > 0 && hurtTest(o, s.x - s.r, s.x + s.r, s.y - s.r * 1.2, s.y + s.r * 1.2)) {
      resolveHit(s.owner, o, { dmg: s.dmg, lv: s.lv, hs: 22, bs: 16, push: 6, special: 1, heavy: 1, launch: s.lv === 'low' ? [2.5, 6] : null }, s.x, s.y, true, s.vx > 0 ? 1 : -1);
      s.life = 0;
    }
  }
  for (let i = shots.length - 1; i >= 0; i--) { const s = shots[i]; if (s.life <= 0 || s.x < game.camL - 120 || s.x > game.camR + 120) shots.splice(i, 1); }
}
function specialVfx(f, m) {
  const t = f.mt - m.st[1], C = CVFX[f.c]; if (!C) return;
  const fx = m.fx, mid = m.box ? (m.box[2] + m.box[3]) / 2 : 130, reach = m.box ? m.box[1] : 120;
  if (fx === 'whip' || fx === 'pseudo' || fx === 'whipLow') { if (t === 0) cfx(f.c, 'pj', 0, 0, { owner: f, ox: reach * .55, oy: fx === 'whipLow' ? 30 : mid, sc: reach / 190, sy: .8, face: f.face }); return; }
  if (fx === 'rise') { if (t === 0) { vfx('06', 1, 0, 0, { owner: f, ox: 40, oy: 150, sc: .9, rot: -1.3, face: f.face }); cfx(f.c, 'ch', 0, 0, { owner: f, ox: 40, oy: 120, sc: .6 }); } return; }
  if (fx === 'vortex' || fx === 'grapes' || fx === 'burst' || fx === 'crown' || fx === 'toxinTrail') { if (t % 10 === 0) cfx(f.c, 'pj', 0, 0, { owner: f, oy: fx === 'toxinTrail' ? 40 : 120, sc: fx === 'toxinTrail' ? .6 : .95 }); return; }
  if (fx === 'spin' || fx === 'whirl') { if (t % 6 === 0) vfx('06', 1, 0, 0, { owner: f, ox: 30, oy: 140, sc: .8, rot: t * .7, face: f.face }); if (t === 0) cfx(f.c, 'ht', 0, 0, { owner: f, oy: 120, sc: .7 }); return; }
  if (fx === 'slash' || fx === 'claw' || fx === 'cells') { if (t % 5 === 0) vfx('06', t % 10 ? 0 : 1, 0, 0, { owner: f, ox: 90, oy: 100 + (t % 15) * 5, sc: .75, face: f.face, rot: (t % 10 ? .3 : -.3) }); if (t % 10 === 0) cfx(f.c, 'ht', 0, 0, { owner: f, ox: 120, oy: 130, sc: .55 }); return; }
  // beam·charge·spears·flagella 등 앞으로 뻗는 기술
  if (t % 7 === 0) cfx(f.c, 'pj', 0, 0, { owner: f, ox: Math.min(reach, 160) * .6, oy: mid, sc: .8, face: f.face });
}
function normalVfx(f, m) {
  const reach = m.box[1], mid = (m.box[2] + m.box[3]) / 2, low = m.lv === 'low' || m.box[3] < 70;
  const heavy = m.heavy || m.dmg >= 60;
  if (m.special || m.hyper) { cfx(f.c, 'pj', 0, 0, { owner: f, ox: Math.min(reach, 170) * .6, oy: low ? 40 : mid, sc: .75, face: f.face }); return; }
  if (low) vfx('06', 2, 0, 0, { owner: f, ox: reach * .6, oy: 30, sc: .55, face: f.face });
  else if (heavy) vfx('06', 1, 0, 0, { owner: f, ox: reach * .55, oy: mid, sc: .6, face: f.face });
  else vfx('06', 0, 0, 0, { owner: f, ox: reach * .55, oy: mid, sc: .42, face: f.face });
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
  if (m.fx === 'pseudo' && t === 0) addFx('whip', f.x, 0, { owner: f, life: 22, len: m.box[1], y: 150, col: f.ch.col, thick: 26 });
  if (m.fx === 'whip' && t === 0) addFx('whip', f.x, 0, { owner: f, life: 18, len: m.box[1], y: 160, col: f.ch.col });
  if (m.fx === 'whipLow' && t === 0) addFx('whip', f.x, 0, { owner: f, life: 18, len: m.box[1], y: 24, col: f.ch.col });
  if (m.fx === 'whirl' && t % 3 === 0) addFx('arc', f.x, f.y + 210, { life: 12, col: f.ch.col, face: f.face, up: 1 });
  if (m.fx === 'claw' && t % 4 === 0) addFx('claw', f.x + 90 * f.face, f.y + 140 + (t % 8) * 4, { life: 10, col: f.ch.col, face: f.face });
  if (m.fx === 'flagella' && t % 3 === 0) addFx('arc', f.x + 40 * f.face, f.y + 120, { life: 12, col: f.ch.col, face: f.face, up: t % 6 === 0 ? 1 : 0 });
  if (m.fx === 'toxinTrail' && t % 3 === 0) addFx('bubbles', f.x, 20, { col: f.ch.col, life: 22, n: 3 });
  if (m.fx === 'spears' && t % 3 === 0) addFx('spear', f.x + 60 * f.face, f.y + 90 + ((t * 37) % 100), { life: 9, col: f.ch.col, face: f.face, len: m.box[1] });
  if (m.fx === 'cells' && t % 3 === 0) { addFx('arc', f.x + 90 * f.face, f.y + 100 + (t % 9) * 10, { life: 10, col: f.ch.col, face: f.face }); addFx('bubbles', f.x + 120 * f.face, 140, { col: '#ff3048', life: 20, n: 3, kind: 'blood' }); }
  if (m.fx === 'burst' && t % 4 === 0) { addFx('ring', f.x, 130, { col: f.ch.col, life: 18, r: 30 + (t % 12) * 4 }); addFx('bubbles', f.x, 140, { col: f.ch.col, life: 26, n: 6 }); }
  if (m.fx === 'grapes' && t % 4 === 0) { addFx('vortex', f.x, 0, { life: 26, col: f.ch.col, owner: f }); addFx('bubbles', f.x, 120, { col: '#f5c542', life: 26, n: 5, kind: 'grape' }); }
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
    if (!vfx('03', 0, cx - 10 * fromDir, cy, { sc: .55, face: -fromDir })) addFx('guard', cx, cy, { col: '#9fe8ff', life: 12, face: -fromDir });
    gain(f, 1); gain(o, 2);
    if (!isShot && (o.x <= game.camL + 50 || o.x >= game.camR - 50)) f.x -= 3 * fromDir;
    game.lastHit = { side: f.side, blocked: true, dmg: chip, label: f.label };
    o.gcReady = 14;
    return;
  }
  if (f.combo === 0 || !comboAlive(o)) resetCombo(f);
  f.combo++; f.maxCombo = Math.max(f.maxCombo || 0, f.combo);
  const counter = !isShot && o.st === 'move' && o.mv && !o.mv.rush && o.mv.st && seg(o) <= 1;
  if (counter) { spec = Object.assign({}, spec, { dmg: spec.dmg * 1.1, hs: (spec.hs || 16) + 4 }); sideBanner('counter', f.side); }
  if (game.mode !== 'train' && !game.firstHit) { game.firstHit = f.side; sideBanner('first_attack', f.side); gain(f, 10); }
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
  if (cx != null && !hitVfx(f, cx, cy, heavy, spec.special || spec.hyper)) addFx('spark', cx, cy, { big: heavy, col: f.ch.col });
  if (heavy) game.shake = Math.max(game.shake, 7);
  floatTxt.push({ x: o.x, y: o.y + 225, txt: String(dmg), t: 0, col: f.ch.col2 });
  o.mv = null; o.grabTried = 0; o.face = fromDir > 0 ? -1 : 1; o.turnT = 0;
  if (o.hp <= 0) { game.koHyper = !!spec.hyper; o.st = 'fall'; o.t = 0; o.vy = 8; o.vx = 4.5 * fromDir; o.y = Math.max(o.y, 1); o.juggle = 9; return; }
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
  updateVfx();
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
  fx.length = 0; shots.length = 0; floatTxt.length = 0; vfxs.length = 0;
  resetPositions();
  document.body.classList.toggle('tbOpen', opt.mode === 'train' && !isTouch);
  document.body.classList.toggle('easy', !!(opt.mode === 'online' ? sel.easy : game.opt.easy));
  showScreen('play'); updateTrainUI();
  if (opt.mode !== 'train') { roundBanner(); sfx.round(); }
  bgmStart(STG.i < 0 ? 0 : STG.i);
}
function roundBanner() { const g = game; bigBanner('ready', { life: 78, sc: .8, top: g.round === 5 ? 'FINAL ROUND' : 'ROUND ' + g.round, text: g.round === 5 ? 'FINAL ROUND' : 'ROUND ' + g.round, sub: '' }); }
function resetPositions(swap) {
  if (!game) return;
  for (const f of [game.p1, game.p2]) {
    let side = f.side === 'p1' ? -1 : 1; if (swap) side = -side;
    Object.assign(f, { x: STAGE_W / 2 + side * 170, y: 0, vx: 0, vy: 0, face: -side, turnT: 0, st: 'idle', t: 0, mv: null, stun: 0, slide: 0, freeze: 0, juggle: 0, inv: 0, combo: 0, comboDmg: 0, grabbed: null, holder: null, maxT: 0, hist: [], ai: null, afterimg: [] });
    f.hp = f.ch.hp; f.hpShow = f.hp;
    if (game.mode === 'train') f.power = 300;
  }
  shots.length = 0; game.camX = STAGE_W / 2; game.roundT = 60 * 60; game.firstHit = null; game.koHyper = false; game.bn = null; game.sbn = [];
}
let bannerT = 0;
function banner(big, small, t) { const b = $('#banner'); b.innerHTML = '<b>' + big + '</b>' + (small ? '<small>' + small + '</small>' : ''); b.classList.remove('hidden'); b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); bannerT = t || 70; }

function step() {
  const g = game; if (!g || !g.running || g.paused) return;
  g.tick++;
  if (bannerT > 0 && --bannerT === 0) $('#banner').classList.add('hidden');
  if (g.bn) { g.bn.t++; if (g.bn.t >= g.bn.life) g.bn = null; }
  if (g.sbn) for (let k = g.sbn.length - 1; k >= 0; k--) if (++g.sbn[k].t >= g.sbn[k].life) g.sbn.splice(k, 1);
  if (g.cshow) for (const sd of ['p1', 'p2']) if (g.cshow[sd] && ++g.cshow[sd].t > 100) g.cshow[sd] = null;
  if (g.cmdShow && --g.cmdShow.t <= 0) g.cmdShow = null;
  const p1 = g.p1, p2 = g.p2, fighting = g.phase === 'fight';
  if (g.mode === 'online') { p1.inp = fighting ? ONL.pair[0] : {}; p2.inp = fighting ? ONL.pair[1] : {}; }
  else p1.inp = fighting ? (g.mode === 'watch' ? cpuInput(p1) : readInput('p1')) : {};
  if (g.mode === 'online') { /* 위에서 넣음 */ }
  else if (g.mode === 'versus') p2.inp = fighting ? readInput('p2') : {};
  else if (g.mode === 'cpu' || g.mode === 'watch') p2.inp = fighting ? cpuInput(p2) : {};
  else p2.inp = fighting ? dummyInput(p2) : {};
  if (g.mode === 'train' && g.rec.on) { g.rec.data.push(Object.assign({}, p1.inp)); if (g.rec.data.length > 600) g.rec.data.shift(); }
  logInput(p1);
  if (g.phase === 'intro') { g.phaseT++; if (g.phaseT === 80) { bigBanner('fight', { life: 46, sc: 1, text: 'FIGHT!', sub: '시작!' }); sfx.go(); } if (g.phaseT >= 100) { g.phase = 'fight'; g.phaseT = 0; } }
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
      if (g.roundT <= 0 && p1.hp > 0 && p2.hp > 0) bigBanner('time_over', { life: 100, sc: 1, text: 'TIME OVER', sub: '시간 종료' });
      else if (p1.hp <= 0 && p2.hp <= 0) { bigBanner('double_ko', { life: 110, sc: .95, text: 'DOUBLE K.O.' }); sfx.ko(); g.slow = 50; }
      else if (g.koHyper) { bigBanner('bio_finish', { life: 115, sc: 1, text: 'BIO FINISH!' }); sfx.ko(); sfx.flash(); g.slow = 60; g.shake = 12; }
      else { bigBanner('ko', { life: 100, sc: 1, text: 'K.O.' }); sfx.ko(); g.slow = 50; }
    }
  } else if (g.phase === 'ko') {
    g.phaseT++;
    if (g.phaseT === 120) {
      const r1 = p1.hp / p1.ch.hp, r2 = p2.hp / p2.ch.hp;
      const w = r1 > r2 ? p1 : r2 > r1 ? p2 : null;
      if (w) { w.wins++; if (w.st !== 'move') setState(w, 'win'); }
      const wt = w ? (g.mode === 'online' ? ONL.names[w.side === 'p1' ? 0 : 1] : w.side === 'p1' ? (g.mode === 'watch' ? 'CPU' : '1P') : g.mode === 'cpu' || g.mode === 'watch' ? 'CPU' : '2P') + ' WIN' : 'DRAW';
      const perfect = w && w.hp >= w.ch.hp;
      if (perfect) { w.perfects = (w.perfects || 0) + 1; bigBanner('perfect', { life: 115, sc: .95, sub: wt + ' · ' + w.ch.name }); sfx.max(); }
      else bigBanner(null, { text: wt, sub: w ? w.ch.name + ' 승리' : '무승부', life: 110, col: w ? (w.side === 'p1' ? '#7fe3ff' : '#ff7f98') : '#fff' });
      if (g.opt.arcade && ARC.on && w === p1) { const add = 500 + Math.round(3000 * p1.hp / p1.ch.hp) + Math.max(0, Math.ceil(g.roundT / 60)) * 40 + (perfect ? 5000 : 0); ARC.score += add; ARC.last = add; if (perfect) ARC.perfect++; }
    }
    if (g.phaseT === 240) {
      if (p1.wins >= 2 || p2.wins >= 2 || g.round >= 5) return endMatch();
      g.round++; resetPositions(); g.phase = 'intro'; g.phaseT = 0; roundBanner(); sfx.round();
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
  if (uiOk()) { (game.cshow = game.cshow || {})[f.side] = { n: f.combo, dmg: f.comboDmg, t: 0 }; return; }
  const el = $('#combo' + (f.side === 'p1' ? 1 : 2)); el.innerHTML = '<b>' + f.combo + '</b> HITS<small>' + f.comboDmg + ' 피해</small>';
  el.classList.remove('show'); void el.offsetWidth; el.classList.add('show');
}
function endMatch() {
  const g = game; g.running = false;
  const w = g.p1.wins > g.p2.wins ? g.p1 : g.p2.wins > g.p1.wins ? g.p2 : null;
  if (g.opt.arcade && ARC.on) return arcadeAfter(w === g.p1);
  if (g.mode === 'online') {
    if (ONL.live) NET.send({ t: 'fin', w: [g.p1.wins, g.p2.wins] });
    ONL.live = false; const meW = w && (w.side === 'p1' ? 0 : 1) === ONL.me;
    return showResult({
      pic: w ? w.c : null, title: w ? (meW ? '승리!' : '패배…') : '무승부', sub: (w ? ONL.names[w.side === 'p1' ? 0 : 1] + ' · ' + w.ch.name + ' 승리 · ' : '') + g.p1.wins + ' : ' + g.p2.wins,
      stats: [[ONL.names[0] + ' 최대 콤보', (g.p1.maxCombo || 0) + '타'], [ONL.names[1] + ' 최대 콤보', (g.p2.maxCombo || 0) + '타'], ['퍼펙트', (g.p1.perfects || 0) + ' : ' + (g.p2.perfects || 0)]],
      btns: [['다시 대전', () => { if (NET.role === 'host') NET.send({ t: 'again' }); if (NET.role) onlineView('lobby'); else showScreen('title'); }, 1], ['나가기', () => { NET.leave(); showScreen('title'); }]]
    });
  }
  const who = w ? (w.side === 'p1' ? (g.mode === 'watch' ? 'CPU 1' : '1P') : g.mode === 'cpu' ? '컴퓨터' : g.mode === 'watch' ? 'CPU 2' : '2P') : '';
  showResult({
    pic: w ? w.c : null, title: w ? who + ' 승리!' : '무승부', sub: (w ? w.ch.name + ' · ' : '') + g.p1.wins + ' : ' + g.p2.wins,
    stats: [['1P 최대 콤보', (g.p1.maxCombo || 0) + '타'], ['2P 최대 콤보', (g.p2.maxCombo || 0) + '타'], ['퍼펙트', (g.p1.perfects || 0) + ' : ' + (g.p2.perfects || 0)]],
    btns: [['다시 하기', () => startMatch(Object.assign({}, g.opt, { quick: true })), 1], ['캐릭터 선택', () => { showScreen('select'); buildSelect(); }], ['처음 화면', () => showScreen('title')]]
  });
}
function showResult(o) {
  const pic = $('#resPic'); pic.className = 'resPic'; pic.removeAttribute('style'); if (o.pic && UI['card_' + o.pic]) spr(pic, 'card_' + o.pic); else pic.classList.add('hidden');
  $('#resTitle').textContent = o.title; $('#resSub').textContent = o.sub || '';
  $('#resStats').innerHTML = (o.stats || []).map((r) => '<div><span>' + r[0] + '</span><b>' + r[1] + '</b></div>').join('');
  const box = $('#resBtns'); box.innerHTML = '';
  for (const [t, fn, gold] of o.btns) { const b = document.createElement('button'); b.type = 'button'; b.className = 'mbtn' + (gold ? ' gold' : ''); b.textContent = t; b.onclick = () => { sfx.ok(); fn(); }; box.appendChild(b); }
  showScreen('result');
}

/* ───────── 아케이드 ───────── */
let ARC = { on: false };
function bestScore(v) { try { if (v != null) localStorage.setItem('bf_arcade_best', String(v)); return +(localStorage.getItem('bf_arcade_best') || 0); } catch (e) { return 0; } }
function stageFor(c) { const L = []; STAGES.forEach((s, i) => { if (s.rec.indexOf(c) >= 0) L.push(i); }); return L.length ? L[Math.floor(rnd() * L.length)] : Math.floor(rnd() * STAGES.length); }
function arcadeStart(p1) {
  const rival = RIVAL[p1], pool = CHARS.filter((c) => c !== p1 && c !== rival);
  for (let k = pool.length - 1; k > 0; k--) { const j = Math.floor(rnd() * (k + 1)); [pool[k], pool[j]] = [pool[j], pool[k]]; }
  const foe = pool.filter((c) => CH[c].side !== CH[p1].side), ally = pool.filter((c) => CH[c].side === CH[p1].side);
  const order = foe.concat(ally);
  ARC = { on: true, p1, list: [order[0], order[1], order[2], order[3], order[4], rival, order[5]], i: 0, score: 0, cont: 0, perfect: 0, last: 0 };
  arcadeNext();
}
// 허브 목표·랭킹: 아케이드가 끝날 때(클리어 또는 그만하기) 한 번 기록
function arcadeRecord(beaten) {
  if (!window.BioGoal || !ARC.p1 || ARC.recorded) return; ARC.recorded = true;
  const nm = CH[ARC.p1].name, sc = ARC.score;
  BioGoal.result('bio-fighters', beaten, { ok: beaten >= BioGoal.GOALS['bio-fighters'].t, text: beaten + '명 격파 · ' + sc.toLocaleString() + '점 · ' + nm,
    rank: { v: BioGoal.key([[beaten, 8, 1], [sc, 1e8, 1]]), f: { wins: beaten >= 7 ? '7 / 7 클리어' : beaten + ' / 7', score: sc, char: nm } } });
}
function arcadeLabel(i) { return i === 5 ? '라이벌전' : i === 6 ? '최종전' : '제 ' + (i + 1) + ' 경기'; }
function arcadeNext() {
  const o = ARC.list[ARC.i];
  startMatch({ mode: 'cpu', arcade: true, p1: ARC.p1, p2: o, cpuLv: [1, 1, 2, 2, 2, 3, 3][ARC.i], easy: sel.easy, stage: stageFor(o), label: arcadeLabel(ARC.i) + ' · ' + (ARC.i + 1) + ' / 7' });
}
function arcadeAfter(won) {
  const g = game;
  if (won) {
    const bonus = 2000 + ARC.i * 1000; ARC.score += bonus; ARC.i++;
    if (ARC.i >= 7) {
      const prev = bestScore(), best = Math.max(prev, ARC.score); bestScore(best); ARC.on = false; bgmStop(); setTimeout(() => arcadeRecord(7), 400);
      showResult({ pic: ARC.p1, title: '🏆 아케이드 클리어!', sub: CH[ARC.p1].name + '(으)로 7명을 모두 이겼어요! 몸속이 평화를 되찾았어요.',
        stats: [['최종 점수', ARC.score.toLocaleString()], ['최고 기록', best.toLocaleString() + (ARC.score >= prev && ARC.score > 0 ? ' (새 기록!)' : '')], ['퍼펙트', ARC.perfect + '번'], ['이어하기', ARC.cont + '번']],
        btns: [['다시 도전', () => arcadeStart(ARC.p1), 1], ['캐릭터 선택', () => { sel.mode = 'arcade'; showScreen('select'); buildSelect(); }], ['처음 화면', () => showScreen('title')]] });
      return;
    }
    const nx = ARC.list[ARC.i];
    showResult({ pic: ARC.p1, title: '승리!', sub: '다음 상대: ' + CH[nx].name + ' (' + arcadeLabel(ARC.i) + ')',
      stats: [['이번 경기 보너스', '+' + bonus.toLocaleString()], ['점수', ARC.score.toLocaleString()], ['최대 콤보', (g.p1.maxCombo || 0) + '타'], ['남은 상대', (7 - ARC.i) + '명']],
      btns: [['다음 경기 ▶', arcadeNext, 1], ['그만하기', () => { bestScore(Math.max(bestScore(), ARC.score)); ARC.on = false; showScreen('title'); arcadeRecord(ARC.i); }]] });
  } else {
    showResult({ pic: g.p2.c, title: '패배…', sub: CH[g.p2.c].name + '에게 졌어요. 이어서 할까요? (점수가 절반이 돼요)',
      stats: [['점수', ARC.score.toLocaleString()], ['진행', (ARC.i + 1) + ' / 7'], ['최고 기록', bestScore().toLocaleString()]],
      btns: [['이어하기', () => { ARC.cont++; ARC.score = Math.floor(ARC.score / 2); arcadeNext(); }, 1], ['그만하기', () => { bestScore(Math.max(bestScore(), ARC.score)); ARC.on = false; showScreen('title'); arcadeRecord(ARC.i); }]] });
  }
}

/* VS 화면 + 불러오기 → 경기 시작 */
let loadSeq = 0;
function startMatch(opt) {
  const my = ++loadSeq;
  if (opt.stage == null || opt.stage < 0) opt.stage = Math.floor(rnd() * STAGES.length);
  const need = [opt.p1, opt.p2].filter((c, k, a) => a.indexOf(c) === k);
  const ready = need.every(charReady) && STG.i === opt.stage && STG.fr[0] && (vfxOk() || !VFX);
  if (ready && opt.quick) { newGame(opt); return; }
  const st = STAGES[opt.stage] || {};
  for (const k of [1, 2]) { const c = k === 1 ? opt.p1 : opt.p2; const el = $('#vsC' + k); el.removeAttribute('style'); spr(el, 'card_' + c); $('#vsN' + k).textContent = CH[c].name; $('#vsE' + k).textContent = CH[c].en; $('#vsS' + k).textContent = CH[c].side === 'pathogen' ? '병원체' : '면역'; $('#vsS' + k).className = 'vsBadge ' + CH[c].side; }
  spr($('#vsLogo'), 'banner_vs');
  $('#vsStage').textContent = '무대 · ' + (st.name || '');
  $('#vsRound').textContent = opt.label || { online: '온라인 대전', train: '연습 모드', cpu: '컴퓨터와 대전', versus: '2인 대전', watch: '관전' }[opt.mode] || '';
  $('#sc-vs').style.backgroundImage = st.id ? 'linear-gradient(rgba(10,2,12,.55),rgba(10,2,12,.85)),url("' + ROOT + 'stage/' + st.id + '_th.webp")' : '';
  showScreen('vs'); sfx.round();
  let tot = need.reduce((a, c) => a + A[c].pages.length, 0) + 1, done = 0;
  const bar = $('#vsBar'), txt = $('#vsTxt'); const tick = () => { done++; bar.style.width = Math.min(100, done / tot * 100) + '%'; };
  bar.style.width = '0%'; txt.textContent = '선수 입장 중…';
  for (const c of need) if (charReady(c)) done += A[c].pages.length;
  const t0 = performance.now();
  Promise.all(need.map((c) => charReady(c) ? null : loadChar(c, tick)).concat([loadStage(opt.stage).then(tick), loadVfx()])).then(() => {
    if (my !== loadSeq) return;
    bar.style.width = '100%'; txt.textContent = '준비 완료!';
    setTimeout(() => { if (my === loadSeq && screen === 'vs') newGame(opt); }, Math.max(250, 1500 - (performance.now() - t0)));
  }).catch((e) => { if (my === loadSeq) txt.textContent = '그림을 불러오지 못했어요: ' + e + ' — 다시 시도해 주세요.'; });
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
  const fr = STG.fr; if (!fr[0]) return drawStageOld(g2, camX, t);
  const n = (STAGES[STG.i] || {}).frames || 1; const im = fr[Math.floor(t / 5) % n] || fr[0];
  g2.fillStyle = '#07020a'; g2.fillRect(-20, -20, W + 40, H + 40);
  g2.drawImage(im, -clamp(camX, 0, STAGE_W - W) * .15, -51, 1050, 592);
  const sh = g2.createLinearGradient(0, GROUND - 30, 0, H); sh.addColorStop(0, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(0,0,0,.35)');
  g2.fillStyle = sh; g2.fillRect(0, GROUND - 30, W, H - GROUND + 30);
}
function drawStageOld(g2, camX, t) {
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
    const C = vfxOk() && CVFX[s.owner.c];
    if (C) {
      const v = C.pj, S = VFX.sheets[v[0]], f = S.f[v[1] * 4 + (Math.floor(s.t / 4) % 4)], im = VIMG[f[0]], dir = Math.sign(s.vx) || 1, sc = clamp(s.r / 34, .55, 1.1) * .8;
      g2.save(); g2.translate(s.x - game.camL, GROUND - s.y); g2.scale(dir * sc, sc); if (S.blend === 'additive') g2.globalCompositeOperation = 'lighter';
      g2.drawImage(im, f[1], f[2], f[3], f[4], f[5], f[6], f[3], f[4]); g2.restore(); continue;
    }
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
    } else if (s.kind === 'grape' || s.kind === 'histamine' || s.kind === 'toxin') {
      // 공 덩어리: 포도알(MRSA)·히스타민 과립(비만세포)·독소 구체(대장균)
      const P = { grape: ['#ffe27a', '#c98a12', 7, .42], histamine: ['#ffd08a', '#d2721a', 6, .45], toxin: ['#c8ff8a', '#3f9a18', 5, .5] }[s.kind];
      g2.rotate(s.t * .12 * dir);
      for (let k = 0; k < P[2]; k++) { const a = k / P[2] * Math.PI * 2, rr = s.r * .55; const bx = Math.cos(a) * rr, by = Math.sin(a) * rr; const gr = g2.createRadialGradient(bx - 4, by - 4, 2, bx, by, s.r * P[3]); gr.addColorStop(0, '#fff'); gr.addColorStop(.35, P[0]); gr.addColorStop(1, P[1]); g2.fillStyle = gr; g2.beginPath(); g2.arc(bx, by, s.r * P[3], 0, 7); g2.fill(); }
      const gc = g2.createRadialGradient(-4, -4, 2, 0, 0, s.r * .5); gc.addColorStop(0, '#fff'); gc.addColorStop(.4, P[0]); gc.addColorStop(1, P[1]); g2.fillStyle = gc; g2.beginPath(); g2.arc(0, 0, s.r * .5, 0, 7); g2.fill();
      if (s.kind === 'toxin') { g2.globalAlpha = .5; g2.strokeStyle = '#b6ff5a'; g2.lineWidth = 2; for (let k = 0; k < 6; k++) { const a = k + s.t * .2; g2.beginPath(); g2.arc(Math.cos(a) * s.r * 1.2, Math.sin(a) * s.r * 1.2, 4, 0, 7); g2.stroke(); } }
    } else if (s.kind === 'quake') {
      // 땅을 타고 가는 충격파
      g2.scale(dir, 1); g2.globalCompositeOperation = 'lighter';
      for (let k = 0; k < 4; k++) { const h = 30 + 22 * Math.abs(Math.sin(s.t * .5 + k)), xx = -k * 16; g2.fillStyle = hexA(s.owner.ch.col, .75 - k * .15); g2.beginPath(); g2.moveTo(xx - 12, 18); g2.lineTo(xx, 18 - h); g2.lineTo(xx + 12, 18); g2.closePath(); g2.fill(); }
      g2.fillStyle = '#fff6c8'; g2.beginPath(); g2.ellipse(4, 14, 20, 6, 0, 0, 7); g2.fill();
    } else if (s.kind === 'antibody') {
      // Y자 항체
      g2.scale(dir, 1); g2.rotate(-Math.PI / 2 + Math.sin(s.t * .3) * .15); g2.strokeStyle = '#e8f6ff'; g2.lineWidth = 7; g2.lineCap = 'round';
      g2.beginPath(); g2.moveTo(0, s.r); g2.lineTo(0, 0); g2.lineTo(-s.r * .8, -s.r); g2.moveTo(0, 0); g2.lineTo(s.r * .8, -s.r); g2.stroke();
      g2.strokeStyle = s.owner.ch.col; g2.lineWidth = 3; g2.beginPath(); g2.moveTo(0, s.r); g2.lineTo(0, 0); g2.lineTo(-s.r * .8, -s.r); g2.moveTo(0, 0); g2.lineTo(s.r * .8, -s.r); g2.stroke();
    } else if (s.kind === 'antigen') {
      // 가지 돌기 모양 파동
      g2.scale(dir, 1); g2.strokeStyle = '#f2eeff'; g2.lineWidth = 3; g2.lineCap = 'round';
      for (let k = 0; k < 7; k++) { const a = -Math.PI / 2 + (k - 3) * .38 + Math.sin(s.t * .2 + k) * .05; const L = s.r * (1.1 + (k % 2) * .3); g2.beginPath(); g2.moveTo(-s.r * .4, 0); const ex = Math.cos(a + Math.PI / 2) * L, ey = Math.sin(a + Math.PI / 2) * L; g2.lineTo(ex, ey); g2.lineTo(ex + 8, ey + (k - 3) * 2); g2.stroke(); }
      g2.fillStyle = s.owner.ch.col; g2.beginPath(); g2.arc(-s.r * .3, 0, 8, 0, 7); g2.fill();
    } else if (s.kind === 'granule') {
      // 분홍 과립 창끝
      g2.scale(dir, 1); g2.fillStyle = '#ffe3ee'; g2.strokeStyle = '#c23a6c'; g2.lineWidth = 2;
      g2.beginPath(); g2.moveTo(s.r * 1.4, 0); g2.lineTo(0, -10); g2.lineTo(-s.r * .5, 0); g2.lineTo(0, 10); g2.closePath(); g2.fill(); g2.stroke();
      g2.fillStyle = '#ff8fb8'; for (let k = 0; k < 4; k++) { g2.beginPath(); g2.arc(-s.r * .7 - k * 10, Math.sin(s.t * .5 + k) * 6, 6 - k, 0, 7); g2.fill(); }
    } else if (s.kind === 'needle') {
      g2.scale(dir, 1); g2.fillStyle = '#ffe7c8'; g2.strokeStyle = '#a24a10'; g2.lineWidth = 2;
      g2.beginPath(); g2.moveTo(s.r * 1.8, 0); g2.lineTo(-s.r * .2, -4); g2.lineTo(-s.r * .2, 4); g2.closePath(); g2.fill(); g2.stroke();
      g2.fillStyle = '#ff9a3c'; g2.fillRect(-s.r * 1.2, -5, s.r, 10); g2.strokeRect(-s.r * 1.2, -5, s.r, 10);
    } else if (s.kind === 'sickle') {
      // 회전하는 낫
      g2.rotate(s.t * .45 * dir); g2.fillStyle = '#f3e6d0'; g2.strokeStyle = '#7a1622'; g2.lineWidth = 2;
      g2.beginPath(); g2.arc(0, 0, s.r * 1.1, -.2, Math.PI * .95); g2.arc(-s.r * .15, -s.r * .15, s.r * .8, Math.PI * .9, -.1, true); g2.closePath(); g2.fill(); g2.stroke();
      g2.fillStyle = '#5a0c18'; g2.fillRect(-4, -4, 8, 8);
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
      case 'whip': {
        // 채찍·위족: 손에서 판정 끝까지 휘어지는 줄
        const f = e.owner; const cx = f.x - game.camL, cy = GROUND - f.y - e.y; const L = e.len * Math.min(1, (e.t + 2) / 5);
        g2.globalAlpha = 1 - Math.max(0, k - .4) / .6; g2.lineCap = 'round';
        const thick = e.thick || 6;
        for (const [w, c] of [[thick + 6, 'rgba(0,0,0,.35)'], [thick, e.col], [Math.max(2, thick * .35), '#fff']]) {
          g2.strokeStyle = c; g2.lineWidth = w; g2.beginPath(); g2.moveTo(cx + 40 * f.face, cy);
          for (let j = 1; j <= 12; j++) { const q = j / 12; g2.lineTo(cx + (40 + (L - 40) * q) * f.face, cy + Math.sin(q * 9 - e.t * .9) * 10 * (1 - q * .5)); }
          g2.stroke();
        }
        if (e.thick) { g2.fillStyle = e.col; g2.beginPath(); g2.arc(cx + L * f.face, cy, thick * .9, 0, 7); g2.fill(); }
        break;
      }
      case 'claw': { g2.globalCompositeOperation = 'lighter'; g2.globalAlpha = 1 - k; g2.strokeStyle = e.col; g2.lineCap = 'round'; for (let j = 0; j < 3; j++) { g2.lineWidth = 6 * (1 - k) + 2; g2.beginPath(); g2.moveTo(x - 30 * e.face + j * 10 * e.face, y - 40 + j * 12); g2.lineTo(x + 34 * e.face + j * 10 * e.face, y + 10 + j * 12); g2.stroke(); } g2.strokeStyle = '#fff'; g2.lineWidth = 2; g2.beginPath(); g2.moveTo(x - 20 * e.face, y - 30); g2.lineTo(x + 30 * e.face, y + 12); g2.stroke(); break; }
      case 'spear': { g2.globalCompositeOperation = 'lighter'; g2.globalAlpha = 1 - k; const L = (e.len || 200) * (.6 + k * .4); const lg = g2.createLinearGradient(x, 0, x + L * e.face, 0); lg.addColorStop(0, 'rgba(0,0,0,0)'); lg.addColorStop(.7, hexA(e.col, .9)); lg.addColorStop(1, '#fff'); g2.fillStyle = lg; g2.beginPath(); g2.moveTo(x, y - 4); g2.lineTo(x + L * e.face, y); g2.lineTo(x, y + 4); g2.closePath(); g2.fill(); break; }
      case 'bubbles': {
        // 과립·포도알·피·독소 방울이 터져 나감
        if (!e.p) { e.p = []; for (let j = 0; j < (e.n || 8); j++) e.p.push({ a: rnd() * Math.PI * 2, v: 2 + rnd() * 5, r: 4 + rnd() * 8 }); }
        g2.globalAlpha = 1 - k;
        for (const q of e.p) { const d = q.v * e.t, px = x + Math.cos(q.a) * d, py = y + Math.sin(q.a) * d * .7 - e.t * 1.2; const col = e.kind === 'blood' ? '#e01e3a' : e.kind === 'grape' ? '#f5c542' : e.kind === 'toxin' ? '#9cff4a' : e.kind === 'histamine' ? '#ffb347' : e.kind === 'engulf' ? '#ffd27a' : e.col; const gr = g2.createRadialGradient(px - q.r * .3, py - q.r * .3, 1, px, py, q.r); gr.addColorStop(0, '#fff'); gr.addColorStop(.4, col); gr.addColorStop(1, hexA(col.length === 7 ? col : '#ffffff', .1)); g2.fillStyle = gr; g2.beginPath(); g2.arc(px, py, q.r * (1 - k * .4), 0, 7); g2.fill(); }
        break;
      }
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

function fillBar(g2, name, x, y, w, h, r, fromRight) {
  const u = UI[name]; if (!u || r <= 0) return; const im = UIIMG[u[0]]; if (!im) return;
  r = Math.min(1, r); const sw = u[3] * r, dw = w * r;
  if (fromRight) g2.drawImage(im, u[1] + u[3] - sw, u[2], sw, u[4], x + w - dw, y, dw, h);
  else g2.drawImage(im, u[1], u[2], sw, u[4], x, y, dw, h);
}
function digits(g2, n, cx, y, h, align) {
  const str = String(n), dw = h * 64 / 84, tw = dw * .86 * str.length;
  let x = align === 'left' ? cx : align === 'right' ? cx - tw : cx - tw / 2;
  for (const ch of str) { drawUI(g2, 'digit_' + ch, x, y, dw, h); x += dw * .86; }
  return tw;
}
function outText(g2, txt, x, y, size, col, align, font) {
  g2.font = size + 'px ' + (font || '"Black Han Sans", sans-serif'); g2.textAlign = align || 'center'; g2.textBaseline = 'middle';
  g2.lineJoin = 'round'; g2.lineWidth = Math.max(3, size / 5); g2.strokeStyle = '#12040f'; g2.strokeText(txt, x, y); g2.fillStyle = col; g2.fillText(txt, x, y);
}
function drawHUD(g2) {
  const g = game; if (!uiOk()) return drawHUDOld(g2);
  const HX = { p1: [169.5, 271.5], p2: [517.5, 272.25] }, HY = 46.5, HH = 28.5;
  for (const f of [g.p1, g.p2]) {
    const left = f.side === 'p1', x0 = HX[f.side][0], bw = HX[f.side][1];
    g2.fillStyle = '#0b0a18'; g2.fillRect(x0, HY, bw, HH);
    const r = clamp(f.hp / f.ch.hp, 0, 1), rs = clamp(f.hpShow / f.ch.hp, 0, 1);
    fillBar(g2, 'hp_fill_damage_gold', x0, HY, bw, HH, rs, left);
    fillBar(g2, r < .25 ? 'hp_fill_danger_red' : f.ch.side === 'pathogen' ? 'hp_fill_pathogen_crimson' : 'hp_fill_immune_cyan', x0, HY, bw, HH, r, left);
    if (f.flash > 0) { g2.fillStyle = 'rgba(255,255,255,.35)'; if (left) g2.fillRect(x0 + bw * (1 - r), HY, bw * r, HH); else g2.fillRect(x0, HY, bw * r, HH); }
  }
  drawUI(g2, 'hp_dual_frame', 90, 15, 780, 92.25);
  for (const f of [g.p1, g.p2]) {
    const left = f.side === 'p1';
    drawUI(g2, 'icon_' + f.c, left ? 12 : W - 108, 9, 96, 96, !left);
    const tag = g.mode === 'online' ? ONL.names[f.side === 'p1' ? 0 : 1] + ((f.side === 'p1' ? 0 : 1) === ONL.me ? '(나)' : '') : f.side === 'p1' ? (g.mode === 'watch' ? 'CPU' : '1P') : (g.mode === 'cpu' || g.mode === 'watch' ? 'CPU' : g.mode === 'train' ? '연습' : '2P');
    { const nm = tag + ' ' + f.ch.name; g2.font = '17px "Black Han Sans", sans-serif'; const fs = Math.min(17, 17 * 200 / Math.max(1, g2.measureText(nm).width)); outText(g2, nm, left ? 176 : W - 176, 96, fs, '#fff', left ? 'left' : 'right'); }
    if (g.mode !== 'train') for (let k = 0; k < 2; k++) {
      const ox = left ? 412 - k * 27 : 524 + k * 27;
      drawUI(g2, f.wins > k ? (f.ch.side === 'pathogen' ? 'round_orb_win_pathogen' : 'round_orb_win_immune') : 'round_orb_empty', ox, 84, 24, 24);
    }
    // 파워 게이지
    const gx = left ? 18 : W - 18 - 330, gy = 466.5;
    const stocks = Math.floor(f.power / 100), part = (f.power % 100) / 100, full = stocks >= 3;
    g2.fillStyle = '#070b18'; g2.fillRect(gx + 10.5, gy + 7.5, 309, 18);
    fillBar(g2, full || f.maxT > 0 ? 'power_fill_max_cyan' : 'power_fill_gold', gx + 10.5, gy + 7.5, 309, 18, full ? 1 : part, !left);
    drawUI(g2, 'power_gauge_frame', gx, gy, 330, 55.5, !left);
    for (let k = 0; k < 3; k++) {
      const ox = left ? gx + 334 + k * 25 : gx - 4 - 22 - k * 25;
      g2.globalAlpha = k < stocks ? 1 : .22; drawUI(g2, 'stock_orb_lit_gold', ox, gy + 8, 22, 22); g2.globalAlpha = 1;
    }
    if (f.maxT > 0) {
      const lw = 84, lx = left ? gx + 8 : gx + 330 - 8 - lw; drawUI(g2, 'label_max', lx, gy - 26, lw);
      g2.fillStyle = 'rgba(255,70,140,.9)'; const mw = 309 * f.maxT / 600; if (left) g2.fillRect(gx + 10.5, gy + 25.5, mw, 3); else g2.fillRect(gx + 10.5 + 309 - mw, gy + 25.5, mw, 3);
    }
  }
  drawUI(g2, 'timer_frame', 406.5, 9, 147, 67.5);
  if (g.mode === 'train') outText(g2, '∞', W / 2, 43, 38, '#ffd23f');
  else { const sec = Math.max(0, Math.ceil(g.roundT / 60)); if (sec <= 10 && g.phase === 'fight' && (g.tick >> 4) % 2) g2.globalAlpha = .55; digits(g2, String(sec).padStart(2, '0'), W / 2, 24, 38); g2.globalAlpha = 1; }
  if (g.opt.arcade && ARC.on) { outText(g2, (ARC.i === 5 ? '라이벌전' : ARC.i === 6 ? '최종전' : (ARC.i + 1) + ' / 7'), W / 2, 92, 14, '#ffe9a8'); outText(g2, '점수 ' + ARC.score.toLocaleString(), W / 2, 112, 15, '#fff'); }
  // 콤보
  for (const side of ['p1', 'p2']) {
    const c = g.cshow && g.cshow[side]; if (!c) continue;
    const a = Math.min(1, c.t / 12, (100 - c.t) / 14); if (a <= 0) continue;
    const left = side === 'p1', slide = (1 - Math.min(1, c.t / 8)) * 40 * (left ? -1 : 1);
    g2.save(); g2.globalAlpha = a; g2.translate(slide, 0);
    const lw = 120, dh = 54, dw = String(c.n).length * dh * 64 / 84 * .86, tot = dw + 6 + lw;
    const x = left ? 22 : W - 22 - tot;
    digits(g2, c.n, x, 150, dh, 'left'); drawUI(g2, 'label_hits', x + dw + 6, 160, lw);
    outText(g2, c.dmg + ' 피해', left ? x + 4 : x + tot - 4, 218, 16, '#fff', left ? 'left' : 'right', '"Jua", sans-serif');
    g2.restore();
  }
  if (g.mode === 'train' && g.opt.frameInfo) drawTrainInfo(g2);
  if (g.cmdShow) {
    const c = g.cmdShow, a = Math.min(1, c.t / 15);
    g2.save(); g2.globalAlpha = a; g2.textAlign = 'center'; g2.textBaseline = 'middle';
    g2.fillStyle = 'rgba(10,4,14,.75)'; g2.fillRect(W / 2 - 150, 136, 300, 50);
    g2.font = '15px "Jua", sans-serif'; g2.fillStyle = '#ffd23f'; g2.fillText('커맨드 성공! ' + c.txt, W / 2, 150);
    g2.font = '20px "Black Han Sans", sans-serif'; g2.fillStyle = '#fff'; g2.fillText(c.name, W / 2, 172);
    g2.restore();
  }
}
// 이미지 배너 (READY·FIGHT·K.O. 등)
function bigBanner(name, o) {
  if (!game) return; o = o || {};
  if (!uiOk() || (name && !UI['banner_' + name])) { banner(o.text || o.top || (name || '').toUpperCase(), o.sub || '', o.life || 80); return; }
  game.bn = Object.assign({ name, t: 0, life: 80 }, o);
}
function sideBanner(name, side) { if (!game || !uiOk()) return; (game.sbn = game.sbn || []).push({ name, side, t: 0, life: 60 }); }
function drawBanners(g2) {
  const g = game, b = g.bn;
  if (b && b.t < b.life) {
    const k = b.t / 10, pop = b.t < 10 ? 1.9 - .9 * (1 - Math.pow(1 - k, 3)) : 1, a = Math.min(1, b.t / 5, (b.life - b.t) / 10);
    g2.save(); g2.globalAlpha = Math.max(0, a);
    const cy = b.y || 236;
    if (b.name) {
      const u = UI['banner_' + b.name], sc = (b.sc || .9) * pop, w = u[3] * sc, h = u[4] * sc;
      if (b.t < 10) { g2.globalCompositeOperation = 'lighter'; g2.globalAlpha = a * .5; drawUI(g2, 'banner_' + b.name, W / 2 - w * .55, cy - h * .55, w * 1.1, h * 1.1); g2.globalCompositeOperation = 'source-over'; g2.globalAlpha = Math.max(0, a); }
      drawUI(g2, 'banner_' + b.name, W / 2 - w / 2, cy - h / 2, w, h);
      if (b.top) outText(g2, b.top, W / 2, cy - h / 2 - 18, 34, '#fff');
      if (b.sub) outText(g2, b.sub, W / 2, cy + h / 2 + 16, 24, '#ffd23f');
    } else {
      g2.translate(W / 2, cy); g2.scale(pop, pop);
      outText(g2, b.text, 0, 0, 78, b.col || '#fff'); if (b.sub) outText(g2, b.sub, 0, 58, 24, '#ffd23f', 'center', '"Jua", sans-serif');
    }
    g2.restore();
  }
  for (const e of g.sbn || []) {
    const u = UI['banner_' + e.name]; if (!u) continue;
    const a = Math.min(1, e.t / 4, (e.life - e.t) / 10), sc = .42 * (e.t < 6 ? 1.5 - e.t / 12 : 1), w = u[3] * sc, h = u[4] * sc;
    const cx = e.side === 'p1' ? 200 : W - 200;
    g2.save(); g2.globalAlpha = Math.max(0, a); drawUI(g2, 'banner_' + e.name, cx - w / 2, (e.name === 'counter' ? 225 : 170) - h / 2 - Math.min(e.t, 20), w, h); g2.restore();
  }
}
function drawHUDOld(g2) {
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
    const nm = (g.mode === 'online' ? ONL.names[f.side === 'p1' ? 0 : 1] + ((f.side === 'p1' ? 0 : 1) === ONL.me ? '(나) ' : ' ') : f.side === 'p1' ? (g.mode === 'watch' ? 'CPU ' : '1P ') : (g.mode === 'cpu' || g.mode === 'watch' ? 'CPU ' : g.mode === 'train' ? '연습 ' : '2P ')) + f.ch.name;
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
  const L = g.inputLog; let y = 140;
  g2.fillStyle = 'rgba(10,4,14,.55)'; g2.fillRect(8, 128, 98, Math.min(L.length, 12) * 20 + 10);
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
  const bx = W - 236; g2.fillStyle = 'rgba(10,4,14,.55)'; g2.fillRect(bx - 8, 128, 236, lines.length * 22 + 10);
  let yy = 140; for (const [a, b] of lines) { g2.font = '13px "Jua", sans-serif'; g2.fillStyle = '#ffb3c1'; g2.fillText(a, bx, yy); g2.font = '15px "Jua", sans-serif'; g2.fillStyle = '#fff'; g2.fillText(b, bx + 64, yy); yy += 22; }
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
  drawShots(ctx); drawFx(ctx); drawVfx(ctx);
  if (g.opt.boxes && g.mode === 'train') drawBoxes(ctx);
  for (const e of floatTxt) { ctx.globalAlpha = 1 - e.t / 40; ctx.font = '22px "Black Han Sans", sans-serif'; ctx.textAlign = 'center'; ctx.lineWidth = 4; ctx.strokeStyle = '#1a0610'; ctx.strokeText(e.txt, e.x - g.camL, GROUND - e.y); ctx.fillStyle = e.col; ctx.fillText(e.txt, e.x - g.camL, GROUND - e.y); ctx.globalAlpha = 1; }
  ctx.restore();
  if (g.superT > 0 && g.superBy) { const by = g.superBy; const k = 1 - g.superT / 34; ctx.save(); ctx.globalAlpha = Math.min(1, k * 4) * (g.superT > 6 ? 1 : g.superT / 6); ctx.font = '44px "Black Han Sans", sans-serif'; ctx.textAlign = by.side === 'p1' ? 'left' : 'right'; ctx.textBaseline = 'middle'; const tx = by.side === 'p1' ? 40 + (1 - Math.min(1, k * 3)) * -120 : W - 40 + (1 - Math.min(1, k * 3)) * 120; ctx.lineWidth = 7; ctx.strokeStyle = '#1a0610'; ctx.strokeText(g.superName, tx, 150); ctx.fillStyle = by.ch.col2; ctx.fillText(g.superName, tx, 150); ctx.restore(); }
  drawHUD(ctx); drawBanners(ctx);
  if (g.mode === 'online' && ONL.live && ONL.stall && performance.now() - ONL.stall > 700) { ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.fillRect(W / 2 - 170, H / 2 - 30, 340, 60); outText(ctx, '상대를 기다리는 중…', W / 2, H / 2 + 9, 24, '#ffe9a8'); }
}

/* 고정 60틱 루프 */
let acc = 0, lastT = 0;
function loop(ts) {
  requestAnimationFrame(loop);
  if (screen === 'select') { selectTick(ts); return; }
  if (!game || screen !== 'play') return;
  if (!lastT) lastT = ts; const dt = Math.min(100, ts - lastT); lastT = ts;
  acc += dt; let n = 0;
  if (game.mode === 'online') {
    while (acc >= 1000 / 60 && n < 6) { if (!onlineTryStep()) { acc = Math.min(acc, 1000 / 60); break; } acc -= 1000 / 60; n++; }
    if (n >= 6) acc = 0; render(); return;
  }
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
  if (s !== 'play' && !(s === 'result' && game && game.opt.arcade)) bgmStop();
  if (s !== 'play') { $('#banner').classList.add('hidden'); bannerT = 0; for (const c of ['#combo1', '#combo2']) $(c).classList.remove('show'); }
  if (s === 'play') { lastT = 0; acc = 0; resize(); }
}
function togglePause() { if (!game) return; if (game.mode === 'online') { if (game.running && confirm('온라인 대전을 그만두고 나갈까요?')) { ONL.live = false; game.running = false; NET.leave(); showScreen('title'); } return; } game.paused = !game.paused; $('#sc-pause').classList.toggle('hidden', !game.paused); }
const sel = { mode: 'train', p1: 'nk', p2: 'cv', cpuLv: 2, easy: false, stage: -1, side: 'p1' };
const MODE_KO = { online: '온라인 대전 · 내 캐릭터 고르기', arcade: '아케이드 · 7연전', train: '연습 모드', cpu: '컴퓨터와 대전', versus: '2인 대전', watch: '컴퓨터끼리 관전' };
function pickChar(c) {
  sel[sel.side] = c; sfx.sel(); loadChar(c).catch(() => {});
  if (sel.mode !== 'arcade' && sel.mode !== 'online' && sel.side === 'p1') sel.side = 'p2';
  buildSelect();
}
function buildSelect() {
  const solo = sel.mode === 'arcade' || sel.mode === 'online'; if (solo) sel.side = 'p1';
  $('#modeName').textContent = MODE_KO[sel.mode];
  const grid = $('#cardGrid');
  if (!grid.children.length) {
    for (const c of CHARS) {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'cardB'; b.dataset.c = c; b.title = CH[c].name;
      b.innerHTML = '<i class="cimg"></i><i class="cur c1"></i><i class="cur c2"></i><span class="cname">' + CH[c].name + '</span>';
      spr(b.children[0], 'card_' + c); spr(b.children[1], 'select_cursor_1p_cyan'); spr(b.children[2], 'select_cursor_2p_crimson');
      b.onclick = () => pickChar(c);
      grid.appendChild(b);
    }
    const row = $('#stRow');
    STAGES.concat([null]).forEach((st, k) => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'stB'; b.dataset.i = st ? k : -1;
      b.innerHTML = st ? '<img alt="" src="' + ROOT + 'stage/' + st.id + '_th.webp"><span>' + st.name + '</span>' : '<i>🎲</i><span>무작위</span>';
      b.onclick = () => { sel.stage = st ? k : -1; sfx.sel(); buildSelect(); };
      row.appendChild(b);
    });
  }
  for (const b of grid.children) { b.classList.toggle('p1', sel.p1 === b.dataset.c); b.classList.toggle('p2', !solo && sel.p2 === b.dataset.c); }
  for (const b of $('#stRow').querySelectorAll('.stB')) b.classList.toggle('on', +b.dataset.i === sel.stage);
  $('#stWrap').classList.toggle('hidden', solo && !(sel.mode === 'online' && NET.role === 'host'));
  const p2n = sel.mode === 'cpu' || sel.mode === 'watch' ? '컴퓨터' : sel.mode === 'train' ? '연습 상대' : '2P';
  $('#tab-p1').textContent = sel.mode === 'watch' ? '컴퓨터 1' : '1P'; $('#tab-p2').textContent = p2n;
  $('#tab-p1').classList.toggle('on', sel.side === 'p1'); $('#tab-p2').classList.toggle('on', sel.side === 'p2'); $('#tab-p2').classList.toggle('hidden', solo);
  $('#selHint').textContent = solo ? '내 캐릭터를 고르세요' : (sel.side === 'p1' ? '1P' : p2n) + ' 캐릭터를 고르는 중';
  for (const side of ['p1', 'p2']) {
    const box = $('#prev-' + side), c = sel[side], info = box.querySelector('.pInfo');
    box.classList.toggle('on', sel.side === side && !solo); box.classList.toggle('arc', solo && side === 'p2');
    if (sel.mode === 'online' && side === 'p2') { info.innerHTML = '<span class="badge gold">온라인</span><b>상대는 자기 기기에서 골라요</b><p>' + (NET.role === 'host' ? '무대는 방장이 정해요. 🎲 무작위도 돼요.' : '무대는 방장이 정해요.') + '</p>'; continue; }
    if (solo && side === 'p2') {
      info.innerHTML = '<span class="badge gold">아케이드</span><b>7연전 도전</b><p>상대 7명과 차례로 싸워요. 6번째는 라이벌 <em>' + CH[RIVAL[sel.p1]].name + '</em>! 뒤로 갈수록 상대가 강해져요.</p><p>최고 기록 <em>' + bestScore().toLocaleString() + '</em>점</p>';
      continue;
    }
    info.innerHTML = '<span class="badge ' + CH[c].side + '">' + (CH[c].side === 'pathogen' ? '병원체' : '면역') + '</span><b style="color:' + CH[c].col + '">' + CH[c].name + '</b><small>' + CH[c].en + '</small><p>' + CH[c].blurb + (side === 'p2' && sel.p1 === sel.p2 ? ' (같은 캐릭터라 색이 바뀌어요)' : '') + '</p>';
    loadChar(c).catch(() => {});
  }
  $('#cpuRow').classList.toggle('hidden', sel.mode !== 'cpu' && sel.mode !== 'watch');
  for (const b of document.querySelectorAll('[data-lv]')) b.classList.toggle('on', +b.dataset.lv === sel.cpuLv);
  $('#easyChk').checked = sel.easy;
  $('#selGo').textContent = sel.mode === 'online' ? '이 캐릭터로 준비!' : solo ? '도전 시작!' : '싸우기!';
}
function selectTick(ts) {
  for (const side of ['p1', 'p2']) {
    const cv = $('#pv-' + side); if (!cv) continue; const g2 = cv.getContext('2d'); const c = sel[side];
    g2.setTransform(1, 0, 0, 1, 0, 0); g2.clearRect(0, 0, cv.width, cv.height);
    if ((sel.mode === 'arcade' || sel.mode === 'online') && side === 'p2') { g2.globalAlpha = .9; drawUI(g2, 'banner_vs', 25, 60, 250); g2.globalAlpha = 1; continue; }
    const fg = g2.createRadialGradient(150, 300, 10, 150, 300, 150); fg.addColorStop(0, hexA(CH[c].col, .45)); fg.addColorStop(1, 'rgba(0,0,0,0)');
    g2.fillStyle = fg; g2.fillRect(0, 200, 300, 120);
    if (charReady(c)) { g2.imageSmoothingQuality = 'high'; drawFrame(g2, c, ANIM.idle[Math.floor(ts / 90) % 12], 150, 304, side === 'p2' ? -1 : 1, { alt: side === 'p2' && sel.p1 === sel.p2 && ALT[c].length }); }
    else { drawUI(g2, 'card_' + c, 70, 60, 160, 200); g2.font = '16px "Jua", sans-serif'; g2.textAlign = 'center'; g2.fillStyle = '#fff'; g2.fillText('불러오는 중…', 150, 290); }
  }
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

/* ───────── 온라인 1:1 (방 코드) ─────────
   두 기기가 같은 경기를 똑같이 돌리고 '입력'만 주고받는다(입력 지연 + 기다리기 방식).
   방장이 1P(왼쪽), 참가자가 2P(오른쪽). 30틱마다 상태를 비교해 어긋나면 방장 상태로 맞춘다. */
const NET = (() => {
  const PREFIX = 'biofight-v1-', BC = 'biofight-bc-v1-', VER = 1, MAXP = 2;
  const genCode = () => { const c = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; let s = ''; for (let i = 0; i < 4; i++) s += c[Math.floor(Math.random() * c.length)]; return s; };
  const opts = () => ({ debug: 0, config: { iceServers: [{ urls: ['stun:stun.l.google.com:19302'] }, { urls: ['turn:eu-0.turn.peerjs.com:3478', 'turn:us-0.turn.peerjs.com:3478'], username: 'peerjs', credential: 'peerjsp' }] } });
  const N = { role: null, code: '', myId: 'f' + Math.random().toString(36).slice(2, 10), peer: null, hostConn: null, bc: null, conns: new Map(), seen: new Map(), lastHost: 0, players: [], on: {}, online: true };
  N.listen = (t, f) => (N.on[t] = N.on[t] || []).push(f); N.emit = (t, m) => (N.on[t] || []).forEach((f) => f(m));
  function openPeer(id) {
    return new Promise((ok, no) => {
      if (!window.Peer) return no(new Error('no-peer')); let p; try { p = id ? new Peer(id, opts()) : new Peer(opts()); } catch (e) { return no(e); }
      const wait = window.BioRelay && BioRelay.wait ? BioRelay.wait(9000) : 9000; const to = setTimeout(() => { try { p.destroy(); } catch (e) { /* 무시 */ } no(new Error('timeout')); }, typeof wait === 'number' ? wait : 9000);
      p.on('open', () => { clearTimeout(to); ok(p); }); p.on('error', (e) => { clearTimeout(to); no(e); });
    });
  }
  function openBc(code) { try { N.bc = new BroadcastChannel(BC + code); N.bc.onmessage = (e) => { const m = e.data; if (!m) return; if (N.role === 'host' && m.from && m.from !== N.myId) onHost(m, null); else if (N.role === 'guest' && !m.from && (!m.to || m.to === N.myId) && m.src !== N.myId) onGuest(m); }; } catch (e) { N.bc = null; } }
  const sendC = (c, m) => { if (c && c.open) try { c.send(m); } catch (e) { /* 무시 */ } };
  function broadcast(m) { for (const [, c] of N.conns) sendC(c, m); if (N.bc) try { N.bc.postMessage(m); } catch (e) { /* 무시 */ } }
  function toHost(m) { m.from = N.myId; if (N.hostConn && N.hostConn.open) sendC(N.hostConn, m); else if (N.bc) try { N.bc.postMessage(m); } catch (e) { /* 무시 */ } }
  N.send = (m) => { if (N.role === 'host') broadcast(Object.assign({ src: N.myId }, m)); else if (N.role === 'guest') toHost(Object.assign({}, m)); };
  N.host = async (nick) => {
    N.leave(); N.role = 'host'; N.players = [{ id: N.myId, name: nick }];
    for (let k = 0; k < 3 && !N.peer; k++) { N.code = genCode(); try { N.peer = await openPeer(PREFIX + N.code); } catch (e) { if (!(e && e.type === 'unavailable-id')) break; } }
    if (N.role !== 'host') return '';
    if (!N.code) N.code = genCode(); openBc(N.code);
    if (N.peer) { N.peer.on('connection', (c) => { c.on('data', (m) => onHost(m, c)); c.on('close', () => { if (c.pid) drop(c.pid); }); }); try { if (window.BioRelay && BioRelay.setInfo) BioRelay.setInfo(N.peer, { name: nick + '의 방', playing: false }); } catch (e) { /* 무시 */ } }
    N.online = !!N.peer; N.emit('lobby'); return N.code;
  };
  function onHost(m, c) {
    if (!m || !m.t) return; const pid = m.from; if (!pid) return; N.seen.set(pid, performance.now());
    const reply = (r) => { if (c) sendC(c, r); else if (N.bc) try { N.bc.postMessage(Object.assign({ to: pid }, r)); } catch (e) { /* 무시 */ } };
    if (m.t === 'hello') {
      if (m.v !== VER) return reply({ t: 'deny', why: '게임 버전이 달라요. 새로고침해 주세요.' });
      if (c) { c.pid = pid; N.conns.set(pid, c); }
      if (!N.players.find((p) => p.id === pid)) { if (N.players.length >= MAXP) return reply({ t: 'deny', why: '방이 가득 찼어요 (1:1).' }); N.players.push({ id: pid, name: String(m.name || 'RIVAL').slice(0, 8) }); }
      broadcast({ t: 'lobby', players: N.players, code: N.code }); N.emit('lobby'); return;
    }
    if (m.t === 'bye') return drop(pid); if (m.t === 'ping') return;
    if (!N.players.find((p) => p.id === pid)) return; N.emit(m.t, m);
  }
  function drop(pid) { N.conns.delete(pid); N.seen.delete(pid); const i = N.players.findIndex((p) => p.id === pid); if (i >= 0) { N.players.splice(i, 1); broadcast({ t: 'lobby', players: N.players, code: N.code }); N.emit('left', {}); N.emit('lobby'); } }
  N.join = async (code, nick) => {
    N.leave(); code = String(code || '').trim().toUpperCase(); if (!/^[A-Z0-9]{3,6}$/.test(code)) { N.emit('fail', { why: '방 코드를 확인해 주세요' }); return; }
    N.code = code; N.role = 'guest'; openBc(code); const hello = () => toHost({ t: 'hello', v: VER, name: nick }); hello();
    openPeer().then((p) => { if (N.role !== 'guest') { try { p.destroy(); } catch (e) { /* 무시 */ } return; } N.peer = p; N.hostConn = p.connect(PREFIX + code, { reliable: true }); N.hostConn.on('open', hello); N.hostConn.on('data', onGuest); N.hostConn.on('close', () => { if (N.role === 'guest') N.emit('lost', {}); }); }).catch(() => { /* 같은 브라우저(BroadcastChannel)로만 */ });
    setTimeout(() => { if (N.role === 'guest' && !N.lastHost) { N.leave(); N.emit('fail', { why: '방 [' + code + ']을 찾지 못했어요' }); } }, 12000);
  };
  function onGuest(m) { if (!m || !m.t) return; if (m.src === N.myId) return; N.lastHost = performance.now(); if (m.t === 'deny') { N.leave(); N.emit('fail', { why: m.why }); return; } if (m.t === 'lobby') { N.players = m.players; N.emit('lobby'); return; } N.emit(m.t, m); }
  N.leave = () => {
    if (N.role === 'guest') toHost({ t: 'bye' }); if (N.role === 'host') broadcast({ t: 'deny', why: '방장이 방을 닫았어요.' });
    try { if (N.peer) N.peer.destroy(); } catch (e) { /* 무시 */ } try { if (N.bc) N.bc.close(); } catch (e) { /* 무시 */ }
    N.peer = null; N.hostConn = null; N.bc = null; N.conns.clear(); N.seen.clear(); N.role = null; N.code = ''; N.lastHost = 0; N.players = [];
  };
  setInterval(() => { if (N.role === 'guest') toHost({ t: 'ping' }); if (N.role === 'host') { const now = performance.now(); for (const [pid, t] of N.seen) if (now - t > 15000) drop(pid); } }, 3000);
  addEventListener('beforeunload', () => N.leave());
  return N;
})();

const IBITS = ['u', 'd', 'l', 'r', 'A', 'B', 'C', 'D', 'ev', 'sp', 'hy'];
const encIn = (o) => { let b = 0; IBITS.forEach((k, i) => { if (o[k]) b |= 1 << i; }); return b; };
const decIn = (b) => { const o = {}; IBITS.forEach((k, i) => { if (b & (1 << i)) o[k] = true; }); return o; };
const ONL = {
  nick: (() => { try { return localStorage.getItem('bf_nick') || ''; } catch (e) { return ''; } })(),
  view: 'entry', msg: '', picks: {}, rtt: [], names: ['1P', '2P'], me: 0,
  delay: 4, loc: new Map(), rem: new Map(), sent: 0, stall: 0, myH: new Map(), remH: new Map(), fixes: 0, pair: [{}, {}], live: false
};
function onlineMe() { return NET.role === 'guest' ? 1 : 0; }
function onlineReset(delay) {
  ONL.delay = delay; ONL.loc.clear(); ONL.rem.clear(); ONL.myH.clear(); ONL.remH.clear(); ONL.stall = 0; ONL.fixes = 0;
  for (let f = 1; f <= delay; f++) { ONL.loc.set(f, 0); ONL.rem.set(f, 0); }
  ONL.sent = delay; ONL.live = true;
}
function localOnlineInput() {
  const a = readInput('p1'), b = readInput('p2'), o = {};
  for (const k of IBITS) o[k] = !!(a[k] || b[k]);
  if (!sel.easy) { o.sp = false; o.hy = false; }
  return o;
}
function onlineHash(g) {
  const r = (v) => Math.round(v * 10);
  return [g.p1.hp, g.p2.hp, r(g.p1.x), r(g.p2.x), r(g.p1.y), r(g.p2.y), g.p1.power, g.p2.power, g.roundT, g.p1.wins, g.p2.wins, g.round].join(',');
}
// 한 틱 진행: 이번 틱의 두 사람 입력이 모두 있을 때만 (없으면 false = 기다림)
function onlineTryStep() {
  const g = game; if (!g || !g.running || !ONL.live) return false;
  const F = g.tick + 1;
  while (ONL.sent < F + ONL.delay) { ONL.sent++; const b = encIn(g.phase === 'fight' ? localOnlineInput() : {}); ONL.loc.set(ONL.sent, b); NET.send({ t: 'in', f: ONL.sent, b }); }
  if (!ONL.rem.has(F)) { if (!ONL.stall) ONL.stall = performance.now(); return false; }
  ONL.stall = 0;
  const mine = decIn(ONL.loc.get(F)), theirs = decIn(ONL.rem.get(F));
  ONL.pair = ONL.me === 0 ? [mine, theirs] : [theirs, mine];
  step();
  ONL.loc.delete(F - 2); ONL.rem.delete(F - 2);
  if (g.tick % 30 === 0) {
    const h = onlineHash(g); ONL.myH.set(g.tick, h); NET.send({ t: 'h', f: g.tick, h });
    const rh = ONL.remH.get(g.tick); if (rh != null) onlineCmp(g.tick, h, rh);
    for (const k of ONL.myH.keys()) if (k < g.tick - 600) ONL.myH.delete(k);
  }
  return true;
}
function onlineCmp(f, mine, theirs) {
  ONL.remH.delete(f);
  if (mine === theirs) return;
  ONL.fixes++;
  if (NET.role === 'guest') NET.send({ t: 'fixreq', f });
}
function onlineSnap(g) {
  const fs = (p) => ({ hp: p.hp, power: p.power, x: p.x, y: p.y, vx: p.vx, vy: p.vy, wins: p.wins, face: p.face });
  return { tick: g.tick, roundT: g.roundT, round: g.round, p1: fs(g.p1), p2: fs(g.p2) };
}
NET.listen('fin', (m) => {
  if (!game || game.mode !== 'online' || !ONL.live) return;
  if (NET.role === 'guest' && m.w) { game.p1.wins = m.w[0]; game.p2.wins = m.w[1]; }
  endMatch();
});
NET.listen('in', (m) => { if (typeof m.f === 'number') ONL.rem.set(m.f, m.b | 0); });
NET.listen('h', (m) => { const mh = ONL.myH.get(m.f); if (mh != null) onlineCmp(m.f, mh, m.h); else ONL.remH.set(m.f, m.h); });
NET.listen('fixreq', () => { if (NET.role === 'host' && game && game.mode === 'online' && game.running) NET.send({ t: 'fix', s: onlineSnap(game) }); });
NET.listen('fix', (m) => {
  if (NET.role !== 'guest' || !game || game.mode !== 'online' || !m.s) return;
  const s = m.s; game.roundT = s.roundT; game.round = s.round;
  for (const k of ['p1', 'p2']) Object.assign(game[k], s[k]);
});

/* 대기실 화면 */
function onlineView(v, msg) { ONL.view = v; ONL.msg = msg || ''; showScreen('online'); renderOnline(); }
function escH(s) { return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]); }
function renderOnline() {
  const el = $('#onCard'); if (!el) return;
  const nick = ONL.nick || ('PLAYER' + (10 + Math.floor(Math.random() * 90)));
  if (ONL.view === 'entry') {
    el.innerHTML = '<h2>온라인 대전</h2><p class="note">친구와 1:1 대전 · 방을 만든 사람이 왼쪽(1P), 참가한 사람이 오른쪽(2P)이에요</p>' +
      '<div class="fld"><label>닉네임</label><input id="onNick" maxlength="8" autocomplete="off" spellcheck="false" value="' + escH(nick) + '"></div>' +
      '<div class="row"><button class="mbtn gold" id="onHost" type="button">방 만들기</button></div>' +
      '<div class="fld"><label>방 코드</label><input id="onCode" maxlength="6" placeholder="ABCD" autocomplete="off" style="text-transform:uppercase;width:120px"><button class="mbtn" id="onJoin" type="button">참가</button></div>' +
      (ONL.msg ? '<p class="note err">' + escH(ONL.msg) + '</p>' : '') +
      '<div class="row"><button class="mbtn" id="onBack" type="button">뒤로</button></div>';
    const getNick = () => { ONL.nick = ($('#onNick').value || 'PLAYER').trim().slice(0, 8) || 'PLAYER'; try { localStorage.setItem('bf_nick', ONL.nick); } catch (e) { /* 무시 */ } return ONL.nick; };
    for (const id of ['#onNick', '#onCode']) for (const k of ['keydown', 'keyup']) $(id).addEventListener(k, (e) => { e.stopPropagation(); if (k === 'keydown' && e.key === 'Enter') (id === '#onCode' ? $('#onJoin') : $('#onHost')).click(); });
    $('#onBack').onclick = () => { sfx.ok(); NET.leave(); showScreen('title'); };
    $('#onHost').onclick = async () => { const b = $('#onHost'); b.disabled = true; b.textContent = '방 여는 중…'; ONL.picks = {}; await NET.host(getNick()); if (NET.role === 'host') onlineView('lobby'); };
    $('#onJoin').onclick = () => { const b = $('#onJoin'); b.disabled = true; b.textContent = '찾는 중…'; ONL.picks = {}; ONL.joining = true; NET.join($('#onCode').value, getNick()); };
    return;
  }
  // 대기실
  const host = NET.role === 'host', P = NET.players, full = P.length >= 2;
  const myPick = ONL.picks[NET.myId];
  el.innerHTML = '<h2>대기실</h2>' +
    (host ? '<p class="note">친구에게 방 코드를 알려 주세요</p><div class="code">' + escH(NET.code) + '</div>' + (NET.online === false ? '<p class="note err">인터넷 연결 서버에 닿지 못했어요. 지금은 같은 브라우저의 다른 탭에서만 들어올 수 있어요.</p>' : '') : '<p class="note">방 <b style="color:#ffd36a">' + escH(NET.code) + '</b></p>') +
    '<div class="plist">' + P.map((p, i) => { const pk = ONL.picks[p.id]; return '<div><span>' + (i ? '2P · ' : '1P · ') + escH(p.name) + (p.id === NET.myId ? ' (나)' : '') + '</span><b>' + (pk ? escH(CH[pk.c].name) + ' 준비 완료' : '고르는 중…') + '</b></div>'; }).join('') +
    (full ? '' : '<div class="wait"><span>상대를 기다리는 중…</span></div>') + '</div>' +
    (ONL.msg ? '<p class="note">' + escH(ONL.msg) + '</p>' : '') +
    '<div class="row">' + (full ? '<button class="mbtn gold" id="onPick" type="button">' + (myPick ? '캐릭터 다시 고르기' : '캐릭터 고르기') + '</button>' : '') + '<button class="mbtn" id="onLeave" type="button">나가기</button></div>' +
    (full && myPick ? '<p class="note">' + (host ? '상대가 고르면 바로 시작해요' : '두 사람 모두 고르면 바로 시작해요') + '</p>' : '');
  const pk = $('#onPick'); if (pk) pk.onclick = () => { sfx.ok(); sel.mode = 'online'; sel.side = 'p1'; showScreen('select'); buildSelect(); };
  $('#onLeave').onclick = () => { sfx.ok(); NET.leave(); onlineView('entry'); };
}
function onlinePick(c) {
  if (NET.role === 'host') { ONL.picks[NET.myId] = { c, easy: sel.easy }; NET.send({ t: 'picks', picks: ONL.picks }); onlineView('lobby'); onlineMaybeGo(); }
  else { ONL.picks[NET.myId] = { c, easy: sel.easy }; NET.send({ t: 'pick', c }); onlineView('lobby'); }
}
function onlineMaybeGo() {
  if (NET.role !== 'host' || NET.players.length < 2) return;
  const [a, b] = NET.players; const pa = ONL.picks[a.id], pb = ONL.picks[b.id]; if (!pa || !pb) return;
  const rtt = ONL.rtt.length ? ONL.rtt.slice().sort((x, y) => x - y)[Math.floor(ONL.rtt.length / 2)] : 80;
  const delay = clamp(Math.round(rtt / 2 / (1000 / 60)) + 3, 3, 10);
  const stage = sel.stage >= 0 ? sel.stage : Math.floor(Math.random() * STAGES.length);
  const go = { t: 'go', p1: pa.c, p2: pb.c, stage, delay, names: [a.name, b.name] };
  NET.send(go); onlineStart(go);
}
function onlineStart(m) {
  ONL.picks = {}; ONL.names = m.names; ONL.me = onlineMe(); onlineReset(m.delay);
  startMatch({ mode: 'online', p1: m.p1, p2: m.p2, stage: m.stage, easy: true, label: '온라인 대전 · ' + m.names[0] + ' vs ' + m.names[1] });
}
function onlineEnd(why) {
  ONL.live = false;
  if (game && game.mode === 'online') game.running = false;
  showResult({ pic: null, title: '대전 종료', sub: why, stats: [], btns: [['처음 화면', () => { NET.leave(); showScreen('title'); }, 1]] });
}
NET.listen('lobby', () => {
  if (ONL.joining && NET.role === 'guest') ONL.joining = false;
  for (const id of Object.keys(ONL.picks)) if (!NET.players.find((p) => p.id === id)) delete ONL.picks[id];
  if (screen === 'online') onlineView('lobby');
  if (NET.role === 'host') NET.send({ t: 'picks', picks: ONL.picks });
});
NET.listen('fail', (m) => { ONL.joining = false; onlineView('entry', m && m.why); });
NET.listen('pick', (m) => { if (NET.role !== 'host' || !CH[m.c]) return; ONL.picks[m.from] = { c: m.c }; NET.send({ t: 'picks', picks: ONL.picks }); if (screen === 'online') renderOnline(); onlineMaybeGo(); });
NET.listen('picks', (m) => { if (NET.role !== 'guest') return; ONL.picks = m.picks || {}; if (screen === 'online') renderOnline(); });
NET.listen('go', (m) => { if (NET.role === 'guest') onlineStart(m); });
NET.listen('again', () => { if (NET.role === 'guest' && (screen === 'result' || screen === 'online')) onlineView('lobby'); });
NET.listen('left', () => { if (game && game.mode === 'online' && ONL.live) onlineEnd('상대가 나갔어요.'); else if (screen === 'online') renderOnline(); });
NET.listen('lost', () => { if (game && game.mode === 'online' && ONL.live) onlineEnd('방장과 연결이 끊겼어요.'); else if (screen === 'online' || screen === 'select') onlineView('entry', '방장과 연결이 끊겼어요.'); });
// 통신 왕복 시간 재기 (입력 지연을 정할 때 씀)
NET.listen('rt', (m) => { if (NET.role === 'guest') NET.send({ t: 'rtb', ts: m.ts }); });
NET.listen('rtb', (m) => { if (NET.role === 'host') { ONL.rtt.push(performance.now() - m.ts); if (ONL.rtt.length > 9) ONL.rtt.shift(); } });
setInterval(() => { if (NET.role === 'host' && NET.players.length >= 2 && !(game && game.mode === 'online' && ONL.live)) NET.send({ t: 'rt', ts: performance.now() }); }, 1500);
setInterval(() => { if (game && game.mode === 'online' && ONL.live && screen === 'play' && ONL.stall && performance.now() - ONL.stall > 10000) onlineEnd('상대의 응답이 없어요 (10초).'); }, 1000);

/* ───────── 시작 ───────── */
function titleArt() {
  const el = $('#titleArt'); if (!el || !uiOk()) return; el.innerHTML = '';
  const cv = document.createElement('canvas'); cv.width = 1000; cv.height = 300; const g2 = cv.getContext('2d'); g2.imageSmoothingQuality = 'high';
  const L = ['eo', 'bc', 'ne', 'tc', 'nk'], R = ['pl', 'eb', 'hv', 'fl', 'cv'];
  const put = (c, x, rot, sc) => { g2.save(); g2.translate(x, 160); g2.rotate(rot); g2.shadowColor = 'rgba(0,0,0,.6)'; g2.shadowBlur = 16; drawUI(g2, 'card_' + c, -80 * sc, -100 * sc, 160 * sc, 200 * sc); g2.restore(); };
  L.forEach((c, k) => put(c, 90 + k * 78, -.16 + k * .045, .92 + k * .04));
  R.forEach((c, k) => put(c, 910 - k * 78, .16 - k * .045, .92 + k * .04));
  drawUI(g2, 'banner_vs', 500 - 150, 150 - 105, 300);
  el.appendChild(cv);
}
function init() {
  resize(); setupTouch();
  loadUI((p) => { $('#loadBar').style.width = (p * 100) + '%'; }).then(() => {
    $('#loading').classList.add('hidden'); showScreen('title'); buildSelect(); titleArt(); loadVfx();
  }).catch((fn) => { $('#loadTxt').textContent = '그림을 불러오지 못했어요: ' + fn; });
  requestAnimationFrame(loop);
  $('#onlineBtn').onclick = () => { sfx.ok(); actx(); onlineView('entry'); };
  document.querySelectorAll('[data-mode]').forEach((b) => b.onclick = () => { sel.mode = b.dataset.mode; sfx.ok(); actx(); showScreen('select'); buildSelect(); });
  document.querySelectorAll('[data-lv]').forEach((b) => b.onclick = () => { sel.cpuLv = +b.dataset.lv; sfx.sel(); buildSelect(); });
  $('#easyChk').onchange = (e) => { sel.easy = e.target.checked; };
  $('#selBack').onclick = () => { if (sel.mode === 'online' && NET.role) return onlineView('lobby'); showScreen('title'); };
  $('#selGo').onclick = () => { sfx.ok(); actx(); if (sel.mode === 'online') { if (!NET.role) return showScreen('title'); return onlinePick(sel.p1); } if (sel.mode === 'arcade') return arcadeStart(sel.p1); startMatch({ mode: sel.mode, p1: sel.p1, p2: sel.p2, cpuLv: sel.cpuLv, easy: sel.easy, stage: sel.stage }); };
  $('#tab-p1').onclick = () => { sel.side = 'p1'; sfx.sel(); buildSelect(); };
  $('#tab-p2').onclick = () => { if (sel.mode !== 'arcade') { sel.side = 'p2'; sfx.sel(); buildSelect(); } };
  $('#prev-p1').onclick = () => $('#tab-p1').onclick(); $('#prev-p2').onclick = () => $('#tab-p2').onclick();
  $('#selRand').onclick = () => { const c = CHARS[Math.floor(rnd() * CHARS.length)]; pickChar(c); };
  $('#vsSkip').onclick = () => { if (screen === 'vs') { loadSeq++; if (ONL.live) { ONL.live = false; NET.leave(); showScreen('title'); return; } showScreen('select'); buildSelect(); } };
  $('#pauseBtn').onclick = togglePause;
  $('#resume').onclick = togglePause;
  const leave = (to) => { if (ARC.on && to === 'title' && ARC.i > 0) { ARC.on = false; setTimeout(() => arcadeRecord(ARC.i), 300); } ARC.on = ARC.on && to !== 'title'; game.running = false; game.paused = false; $('#sc-pause').classList.add('hidden'); showScreen(to); if (to === 'select') buildSelect(); };
  $('#toSelect').onclick = () => leave('select');
  $('#toTitle').onclick = () => leave('title');
  const openMoves = () => { const a = game ? game.p1.c : sel.p1; let b = game ? game.p2.c : sel.p2; if (b === a) b = RIVAL[a]; $('#mlBody').innerHTML = '<p class="ml-note">→는 <b>상대가 있는 쪽</b>, ←는 반대쪽이에요. 자리가 바뀌면 커맨드 방향도 거꾸로 돼요.</p>' + moveListHTML(a) + '<div class="ml-sep"></div>' + moveListHTML(b); $('#sc-moves').classList.remove('hidden'); };
  $('#movesBtn').onclick = () => { if (game && game.running && !game.paused) togglePause(); openMoves(); };
  $('#movesBtn2').onclick = openMoves;
  $('#mlClose').onclick = () => $('#sc-moves').classList.add('hidden');
  $('#keysBtn').onclick = () => $('#sc-keys').classList.remove('hidden');
  $('#keysClose').onclick = () => $('#sc-keys').classList.add('hidden');
  $('#tbBtn').onclick = () => document.body.classList.toggle('tbOpen');
  $('#touchToggle').onclick = () => { touchForced = !touchForced; showScreen(screen); };
  $('#sndBtn').onclick = () => { SND.on = !SND.on; $('#sndBtn').classList.toggle('off', !SND.on); if (!SND.on) bgmStop(); else if (screen === 'play') bgmStart(STG.i); };
  $('#bgmBtn').onclick = () => { BGM.on = !BGM.on; $('#bgmBtn').classList.toggle('off', !BGM.on); if (!BGM.on) bgmStop(); else if (screen === 'play') bgmStart(STG.i); };
  document.querySelectorAll('#trainBar select').forEach((s) => s.onchange = () => { game.opt[s.dataset.opt] = s.value; if (s.dataset.opt === 'dummy') game.p2.ai = null; s.blur(); });
  document.querySelectorAll('#trainBar input[type=checkbox]').forEach((c) => c.onchange = () => { game.opt[c.dataset.opt] = c.checked; if (c.dataset.opt === 'easy') document.body.classList.toggle('easy', c.checked); c.blur(); });
  $('#tReset').onclick = () => { resetPositions(); game.adv = null; game.lastHit = null; game.lastCombo = null; };
  $('#tSwap').onclick = () => { game.swapped = !game.swapped; resetPositions(game.swapped); };
  $('#tRec').onclick = () => { const r = game.rec; if (!r.on) { r.on = true; r.play = false; r.data = []; $('#tRec').textContent = '■ 녹화 끝'; } else { r.on = false; $('#tRec').textContent = '● 녹화'; } };
  $('#tPlay').onclick = () => { const r = game.rec; if (!r.data.length) return; r.on = false; r.play = !r.play; r.i = 0; game.opt.dummy = r.play ? 'record' : 'stand'; $('#tRec').textContent = '● 녹화'; $('#tPlay').textContent = r.play ? '■ 재생 끝' : '▶ 재생'; updateTrainUI(); };
}
window.__onl = ONL; window.BF = { get game() { return game; }, vfx, vfxs, vfxOk, loadVfx, get ARC() { return ARC; }, startMatch, arcadeStart, loadChar, loadStage, charReady, STG, bigBanner, BGM, MV, CH, CHARS, CMDS, newGame, step, render, showScreen, sel, resetPositions, F, MOTION, pushApart };
init();
})();
