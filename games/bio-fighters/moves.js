/* 바이오 파이터즈 3D — 캐릭터와 기술 자료
   방향: f 앞, b 뒤, d 아래, u 위, ff 대시 중, ws 일어서며, ss 횡이동 중 / 버튼: 1 왼손 2 오른손 3 왼발 4 오른발
   판정: h 상단(앉으면 피함) m 중단(앉아 막기 불가) s 특수 중단(둘 다 막힘) l 하단(서서 막기 불가) */
(function (root) {
  'use strict';
  // 기술 하나: 이름, 동작, 발동, 지속, 후딜, 피해, 판정, 거리, 가드 이득, 맞았을 때(숫자=이득, 글자=효과), 그 밖
  const M = (n, a, st, ac, rc, dmg, lv, r, bl, ht, o) => Object.assign({ n, a, st, ac, rc, dmg, lv, r, bl, ht, w: 0.3, mv: 0.25 }, o || {});

  /* 공통 기술. S = 싸움 방식별 동작·거리 보정 */
  const STYLES = {
    box:   { sp: 0, p1: 'jabL', p2: 'jabR', hook: 'hookR', up: 'upperR', mid: 'elbow', big: 'overR', dbl: 'dpalm', r2: 0 },
    kick:  { sp: 0, p1: 'jabL', p2: 'jabR', hook: 'backfist', up: 'upperR', mid: 'elbow', big: 'axeK', dbl: 'dpalm', r2: 0, kr: 0.12 },
    heavy: { sp: 2, p1: 'jabL', p2: 'jabR', hook: 'hookR', up: 'upperR', mid: 'elbow', big: 'hammer', dbl: 'dpalm', r2: 0.18, kr: 0 },
    blade: { sp: 2, p1: 'jabL', p2: 'slashH', hook: 'slashH2', up: 'slashU', mid: 'thrust', big: 'slashD', dbl: 'spinS', r2: 0.55 },
    spear: { sp: 3, p1: 'jabL', p2: 'thrust', hook: 'slashH2', up: 'slashU', mid: 'thrust', big: 'slashD', dbl: 'spinS', r2: 0.85 },
    claw:  { sp: 0, p1: 'clawL', p2: 'clawR', hook: 'clawR', up: 'clawU', mid: 'clawL', big: 'clawD', dbl: 'clawX', r2: 0.22 },
    whip:  { sp: 3, p1: 'jabL', p2: 'whipH', hook: 'whipH', up: 'slashU', mid: 'whipD', big: 'whipD', dbl: 'whipH', r2: 1.0 }
  };
  function common(style) {
    const S = STYLES[style], s = S.sp, R = S.r2, K = S.kr || 0;
    return {
      '1': M('잽', S.p1, 10, 2, 16, 5, 'h', 1.0, 1, 8, { nx: { '1': '1,1', '2': '1,2', '3': '1,3', '4': '1,4' } }),
      '1,1': M('더블 잽', S.p1, 9, 2, 17, 6, 'h', 1.05, -1, 7, { nx: { '2': '1,1,2' } }),
      '1,2': M('원투', S.p2, 10, 2, 19, 8, 'h', 1.1 + R, -1, 6, { nx: { '1': '1,2,1', '4': '1,2,4', '3': '1,2,3' } }),
      '1,1,2': M('더블 잽 보디', S.mid, 14, 3, 22, 13, 'm', 1.15 + R * 0.6, -9, 3, { mv: 0.35 }),
      '1,2,1': M('원투 어퍼', 'upperL', 15, 3, 24, 16, 'm', 1.05, -13, 'kd', { mv: 0.35 }),
      '1,2,3': M('원투 로킥', 'lowK', 17, 3, 24, 11, 'l', 1.15 + K, -12, 0, {}),
      '1,2,4': M('원투 하이킥', 'roundK', 14, 3, 24, 19, 'h', 1.25 + K, -9, 'kd', { ch: 'spin' }),
      '1,3': M('잽 로킥', 'lowK', 16, 3, 24, 10, 'l', 1.15 + K, -13, 0, {}),
      '1,4': M('잽 하이킥', 'roundK', 14, 3, 24, 17, 'h', 1.25 + K, -8, 5, { ch: 'kd' }),
      '2': M('스트레이트', S.p2, 11 + (s >> 1), 2, 19, 9, 'h', 1.15 + R, 0, 6, { nx: { '1': '2,1', '3': '2,3' } }),
      '2,1': M('투원', 'hookL', 13, 3, 21, 11, 'h', 1.05, -4, 5, { nx: { '4': '2,1,4' } }),
      '2,1,4': M('투원 미들킥', 'sideK', 17, 3, 26, 20, 'm', 1.4 + K, -10, 'kd', { mv: 0.5 }),
      '2,3': M('스트레이트 니킥', 'knee', 16, 3, 24, 16, 'm', 1.1, -8, 4, { mv: 0.4 }),
      '3': M('미들킥', 'frontK', 15, 3, 21, 14, 'm', 1.25 + K, -7, 4, { nx: { '4': '3,4' } }),
      '3,4': M('미들 하이', 'roundK', 15, 3, 25, 17, 'h', 1.3 + K, -9, 'kd', {}),
      '4': M('하이킥', 'roundK', 13, 3, 24, 17, 'h', 1.3 + K, -8, 5, { ch: 'L', w: 0.4 }),
      'f1': M('훅', 'hookL', 13, 3, 20, 13, 'h', 1.05, -2, 6, { nx: { '2': 'f1,2' }, w: 0.42 }),
      'f1,2': M('훅 스매시', S.big, 19, 3, 27, 21, 'm', 1.2 + R * 0.7, -12, 'kd', { mv: 0.5 }),
      'f2': M('강타', S.hook, 16 + s, 3, 25, 20, 'h', 1.2 + R, -4, 'kd', { ch: 'spin', w: 0.42, mv: 0.4 }),
      'f3': M('옆차기', 'sideK', 18, 3, 26, 20, 'm', 1.5 + K, -9, 'ws', { mv: 0.5 }),
      'f4': M('돌려차기', 'spinK', 19, 4, 26, 21, 'm', 1.35 + K, -8, 'kd', { mv: 0.45, home: 1, w: 0.9 }),
      'b1': M('백너클', 'backfist', 14, 3, 21, 14, 'h', 1.1, -3, 6, { home: 1, w: 0.9, ch: 'kd' }),
      'b2': M('파워 크러시', S.big, 20 + s, 3, 28, 23, 'm', 1.2 + R * 0.8, -12, 'kd', { armor: 1, mv: 0.45 }),
      'b3': M('무릎 치기', 'knee', 15, 3, 23, 16, 'm', 1.05, -7, 4, { mv: 0.4 }),
      'b4': M('추적 하이킥', 'spinK', 16, 4, 25, 19, 'h', 1.3 + K, -6, 'kd', { home: 1, w: 1.0 }),
      'd1': M('앉아 잽', 'dJab', 10, 2, 17, 5, 's', 1.0, -5, 5, { crouch: 1, crush: 'h' }),
      'd2': M('앉아 훅', 'dJab', 12, 2, 20, 8, 's', 1.05, -4, 4, { crouch: 1, crush: 'h' }),
      'd3': M('로킥', 'lowK', 16, 3, 23, 10, 'l', 1.2 + K, -13, 1, { crush: 'h' }),
      'd4': M('쓸어차기', 'sweep', 20, 4, 32, 17, 'l', 1.35 + K, -24, 'trip', { crouch: 1, crush: 'h', w: 0.5 }),
      'df1': M('미들 견제', S.mid, 13 + (s >> 1), 3, 19, 11, 'm', 1.12 + R * 0.7, -3, 5, { nx: { '2': 'df1,2', '4': 'df1,4' } }),
      'df1,2': M('견제 투', S.p2, 12, 2, 22, 13, 'h', 1.15 + R, -6, 4, { ch: 'kd' }),
      'df1,4': M('견제 로우', 'lowK', 18, 3, 25, 12, 'l', 1.2 + K, -13, 1, {}),
      'df2': M('어퍼컷', S.up, 15 + s, 3, 25, 14, 'm', 1.12 + R * 0.5, -12, 'L', { mv: 0.35 }),
      'df3': M('무릎차기', 'knee', 14, 3, 22, 15, 'm', 1.1, -6, 5, { mv: 0.4 }),
      'df4': M('밀어차기', 'frontK', 14, 3, 21, 13, 'm', 1.3 + K, -6, 4, {}),
      'db3': M('발목 차기', 'lowK', 15, 3, 22, 8, 'l', 1.15 + K, -12, 2, { crouch: 1, crush: 'h' }),
      'u3': M('점프 킥', 'hopK', 18, 4, 24, 18, 'm', 1.3 + K, -8, 'kd', { hop: 1, mv: 0.6 }),
      'u4': M('띄우기 킥', 'hopK', 16, 4, 26, 13, 'm', 1.2 + K, -13, 'L', { hop: 1, mv: 0.4 }),
      'ff1': M('파고들기', S.mid, 16, 3, 22, 18, 'm', 1.25 + R * 0.5, -5, 'kd', { mv: 0.9 }),
      'ff2': M('대시 스트레이트', S.big, 17 + s, 3, 25, 23, 'm', 1.3 + R * 0.6, -7, 'ws', { mv: 1.0 }),
      'ff3': M('플라잉 니', 'fknee', 20, 4, 24, 25, 'm', 1.3, 4, 'ws', { mv: 1.3, hop: 1 }),
      'ff4': M('돌진 옆차기', 'sideK', 18, 4, 25, 23, 'm', 1.55 + K, -6, 'ws', { mv: 1.1 }),
      'ws1': M('기상 엘보', 'elbow', 13, 3, 20, 14, 'm', 1.05, -5, 5, {}),
      'ws2': M('기상 어퍼', S.up, 14 + s, 3, 25, 15, 'm', 1.12 + R * 0.5, -12, 'L', { mv: 0.3 }),
      'ws3': M('기상 니킥', 'knee', 15, 3, 23, 18, 'm', 1.1, -8, 'kd', { mv: 0.35 }),
      'ws4': M('기상 킥', 'frontK', 11, 3, 21, 14, 'm', 1.25 + K, -5, 6, {}),
      'ss2': M('측면 강타', S.hook, 17 + s, 3, 24, 20, 'm', 1.2 + R, -8, 'kd', { mv: 0.4, w: 0.5 }),
      'ss4': M('측면 하단', 'sweep', 19, 3, 28, 15, 'l', 1.3 + K, -16, 4, { crouch: 1, crush: 'h', w: 0.5 }),
      'j1': M('점프 펀치', 'jumpP', 8, 6, 14, 14, 'm', 1.05, -2, 6, { air: 1 }),
      'j4': M('점프 킥', 'jumpK', 9, 7, 14, 18, 'm', 1.25, -4, 'kd', { air: 1 }),
      'wu3': M('기상 하단', 'sweep', 18, 4, 28, 10, 'l', 1.25, -20, 'trip', { crouch: 1, crush: 'h', w: 0.6 }),
      'wu4': M('기상 중단', 'sideK', 18, 4, 26, 14, 'm', 1.35, -14, 'kd', { mv: 0.4 }),
      'th': M('잡기', 'grab', 12, 3, 24, 34, 't', 0.95, 0, 0, { mv: 0.35 }),
      'hb': M('히트 버스트', 'roar', 16, 5, 24, 12, 'm', 1.7, 2, 'kd', { armor: 1, w: 1.2, fx: 'burst', heat: 1 })
    };
  }

  /* 고유 기술 5개: sN 필살(1+2), sF 앞+필살, sB 뒤+필살, sD 아래+필살, sU 위+필살 / hs 히트 스매시 / ra 레이지 아트 */
  const CH = {
    nk: { name: 'NK 세포', en: 'NATURAL KILLER', side: 'immune', st: 'box', col: '#28c8ff', c2: '#ffffff', spd: 1.08, pw: 1, wt: 1, blurb: '빠른 주먹과 돌진으로 몰아붙이는 정석형. 처음 하는 사람에게 좋아요.', tag: ['정석', '러시'],
      mv: {
        sN: M('퍼포린 러시', 'rush', 12, 14, 24, 26, 'm', 1.25, -11, 'kd', { hits: [0, 5, 10, 14], mv: 0.9, fx: 'spark' }),
        sF: M('그랜자임 스트레이트', 'overR', 16, 4, 26, 27, 'm', 1.5, -8, 'ws', { mv: 1.5, fx: 'beam' }),
        sB: M('감시자의 돌려차기', 'spinK', 15, 5, 26, 24, 'h', 1.4, -4, 'spin', { home: 1, w: 1.2, fx: 'arc' }),
        sD: M('살상 라이징 어퍼', 'riseU', 14, 6, 34, 20, 'm', 1.15, -17, 'L', { crush: 'h', hop: 1, fx: 'rise' }),
        sU: M('급강하 니킥', 'fknee', 21, 5, 24, 26, 'm', 1.4, 3, 'tb', { mv: 1.4, hop: 1, fx: 'spark' }) },
      ra: '자연살해 연격', hs: '활성화 폭발' },
    tc: { name: '세포독성 T세포', en: 'KILLER T CELL', side: 'immune', st: 'blade', col: '#3f7dff', c2: '#dfeaff', spd: 1.02, pw: 1.02, wt: 1, blurb: '검으로 멀리서 베는 균형형. 오른손 버튼이 검이에요.', tag: ['검', '거리'],
      mv: {
        sN: M('항원 인식 삼연참', 'triS', 14, 22, 26, 29, 'm', 1.75, -12, 'kd', { hits: [0, 11, 22], mv: 0.8, fx: 'slash' }),
        sF: M('발도 일섬', 'thrustD', 18, 4, 28, 30, 'm', 1.9, -9, 'ws', { mv: 1.9, fx: 'slash' }),
        sB: M('원월참', 'spinS', 18, 6, 27, 25, 'm', 1.75, -8, 'kd', { home: 1, w: 1.3, fx: 'slash' }),
        sD: M('하단 베기', 'lowS', 21, 4, 32, 20, 'l', 1.75, -22, 'trip', { crouch: 1, crush: 'h', w: 0.6, fx: 'slash' }),
        sU: M('승천참', 'slashU', 16, 5, 32, 19, 'm', 1.6, -15, 'L', { hop: 1, fx: 'slash' }) },
      ra: '클론 확장 백연참', hs: '퍼포린 일도' },
    ne: { name: '호중구', en: 'NEUTROPHIL', side: 'immune', st: 'heavy', col: '#1f74f0', c2: '#e4f2ff', spd: 0.96, pw: 1.05, wt: 1.1, blurb: '갑옷으로 버티며 밀고 들어가는 방패병. 파워 크러시가 강해요.', tag: ['갑옷', '반격'],
      mv: {
        sN: M('과립 방출', 'dpalm', 15, 4, 24, 24, 'm', 1.35, -6, 'ws', { mv: 0.7, fx: 'burst' }),
        sF: M('돌격 태클', 'tackle', 18, 8, 26, 28, 'm', 1.3, -7, 'ws', { mv: 2.0, armor: 1, fx: 'beam' }),
        sB: M('철벽 반격', 'hammer', 21, 4, 27, 30, 'm', 1.35, -10, 'tb', { armor: 1, mv: 0.5, fx: 'quake' }),
        sD: M('NETs 그물', 'stomp', 20, 5, 30, 18, 'l', 1.9, -17, 'trip', { w: 1.1, fx: 'web' }),
        sU: M('라이징 실드', 'upperL', 15, 5, 30, 19, 'm', 1.2, -14, 'L', { fx: 'rise' }) },
      ra: '호중구 총진격', hs: '활성산소 폭발' },
    mp: { name: '대식세포', en: 'MACROPHAGE', side: 'immune', st: 'heavy', col: '#ff8a14', c2: '#fff0c8', spd: 0.88, pw: 1.14, wt: 1.25, blurb: '느리지만 주먹 한 방이 아주 커요. 붙잡아 삼키는 잡기가 무서워요.', tag: ['한 방', '잡기'],
      mv: {
        sN: M('위족 난타', 'rush', 15, 20, 26, 32, 'm', 1.45, -10, 'kd', { hits: [0, 7, 14, 20], mv: 0.8, fx: 'fire' }),
        sF: M('용암 스트레이트', 'overR', 19, 4, 28, 33, 'm', 1.7, -8, 'ws', { mv: 1.4, fx: 'fire' }),
        sB: M('식세포 작용', 'grab', 14, 4, 28, 46, 't', 1.15, 0, 0, { mv: 0.5, cg: 1 }),
        sD: M('지각 강타', 'groundP', 22, 5, 30, 24, 'l', 1.8, -15, 'trip', { w: 1.1, fx: 'quake' }),
        sU: M('마그마 어퍼', 'upperR', 17, 5, 30, 22, 'm', 1.35, -14, 'L', { fx: 'fire' }) },
      ra: '통째로 삼키기', hs: '리소좀 폭발' },
    bc: { name: 'B세포', en: 'B CELL', side: 'immune', st: 'box', col: '#ffc21e', c2: '#eaf6ff', spd: 1.0, pw: 1, wt: 1.05, blurb: '항체 빔으로 멀리서 견제하는 기사. 거리를 벌리면 강해요.', tag: ['견제', '빔'],
      mv: {
        sN: M('항체 캐논', 'cast', 20, 5, 28, 23, 'm', 4.2, -13, 'kd', { w: 0.28, mv: 0, fx: 'ray' }),
        sF: M('Y자 돌진', 'dpalm', 17, 5, 26, 27, 'm', 1.5, -7, 'ws', { mv: 1.6, fx: 'beam' }),
        sB: M('기억세포 반격', 'backfist', 14, 5, 25, 23, 'h', 1.25, -3, 'spin', { home: 1, w: 1.2, fx: 'arc' }),
        sD: M('면역글로불린 로우', 'sweep', 19, 5, 32, 19, 'l', 1.5, -22, 'trip', { crouch: 1, crush: 'h', w: 0.7, fx: 'arc' }),
        sU: M('황금 승천권', 'riseU', 15, 6, 33, 20, 'm', 1.2, -16, 'L', { hop: 1, crush: 'h', fx: 'rise' }) },
      ra: '항체 폭풍', hs: '형질세포 대포' },
    dc: { name: '수지상세포', en: 'DENDRITIC CELL', side: 'immune', st: 'claw', col: '#9a7aff', c2: '#f0dcff', spd: 1.1, pw: 0.95, wt: 0.95, blurb: '긴 발톱으로 빠르게 할퀴어요. 연속기가 길어요.', tag: ['연속기', '발톱'],
      mv: {
        sN: M('항원 제시 난무', 'clawRush', 12, 22, 24, 28, 'm', 1.45, -11, 'kd', { hits: [0, 6, 12, 17, 22], mv: 0.9, fx: 'claw' }),
        sF: M('가지돌기 돌진', 'clawD', 16, 4, 25, 25, 'm', 1.6, -7, 'ws', { mv: 1.7, fx: 'claw' }),
        sB: M('회전 가지치기', 'spinS', 16, 6, 25, 23, 'h', 1.5, -5, 'spin', { home: 1, w: 1.2, fx: 'claw' }),
        sD: M('밑동 할퀴기', 'lowS', 17, 4, 27, 15, 'l', 1.45, -13, 4, { crouch: 1, crush: 'h', w: 0.5, fx: 'claw' }),
        sU: M('승천 발톱', 'clawU', 14, 5, 30, 18, 'm', 1.3, -14, 'L', { hop: 1, fx: 'claw' }) },
      ra: '천 갈래 발톱', hs: '사이토카인 물결' },
    eo: { name: '호산구', en: 'EOSINOPHIL', side: 'immune', st: 'spear', col: '#ff5a8a', c2: '#ffe0ea', spd: 0.98, pw: 1.08, wt: 1, blurb: '긴 창으로 상대를 멀리 묶어 두는 창병. 찌르기 거리가 가장 길어요.', tag: ['창', '긴 거리'],
      mv: {
        sN: M('기생충 꿰뚫기', 'triT', 16, 20, 26, 27, 'm', 2.2, -12, 'kd', { hits: [0, 10, 20], mv: 0.5, fx: 'pierce' }),
        sF: M('돌격창', 'thrustD', 19, 5, 28, 29, 'm', 2.2, -9, 'ws', { mv: 1.7, fx: 'pierce' }),
        sB: M('회전창', 'spinS', 19, 7, 27, 24, 'm', 2.0, -9, 'kd', { home: 1, w: 1.4, fx: 'slash' }),
        sD: M('다리 걸기', 'lowS', 21, 4, 31, 18, 'l', 2.0, -21, 'trip', { crouch: 1, crush: 'h', w: 0.7, fx: 'slash' }),
        sU: M('올려 꿰기', 'slashU', 17, 5, 31, 19, 'm', 1.8, -14, 'L', { fx: 'pierce' }) },
      ra: '독성 과립 창비', hs: '과립 투창' },
    mc: { name: '비만세포', en: 'MAST CELL', side: 'immune', st: 'heavy', col: '#ff9a1e', c2: '#fff0a0', spd: 0.86, pw: 1.07, wt: 1.28, blurb: '히스타민을 터뜨리는 거구. 가까이 붙으면 잡기와 폭발이 무서워요.', tag: ['거구', '폭발'],
      mv: {
        sN: M('히스타민 폭발', 'roar', 19, 6, 28, 30, 'm', 1.75, -8, 'ws', { w: 1.3, mv: 0, armor: 1, fx: 'burst' }),
        sF: M('탈과립 태클', 'tackle', 19, 9, 27, 31, 'm', 1.35, -7, 'ws', { mv: 2.0, armor: 1, fx: 'fire' }),
        sB: M('알레르기 베어허그', 'grab', 14, 4, 28, 45, 't', 1.1, 0, 0, { mv: 0.5, cg: 1 }),
        sD: M('부종 짓밟기', 'stomp', 21, 5, 29, 23, 'l', 1.6, -14, 'trip', { w: 1.0, fx: 'quake' }),
        sU: M('쌍권 해머', 'hammer', 22, 4, 28, 30, 'm', 1.35, -9, 'tb', { mv: 0.6, hop: 1, fx: 'quake' }) },
      ra: '아나필락시스', hs: '과립 융단폭격' },
    cv: { name: '코로나 바이러스', en: 'CORONAVIRUS', side: 'pathogen', st: 'heavy', col: '#ff3a4a', c2: '#ffd23a', spd: 0.94, pw: 1.1, wt: 1.15, blurb: '왕관 가시를 두른 장군. 묵직한 돌진과 잡기로 압박해요.', tag: ['압박', '돌진'],
      mv: {
        sN: M('스파이크 난타', 'rush', 14, 16, 25, 30, 'm', 1.35, -10, 'kd', { hits: [0, 6, 11, 16], mv: 0.9, fx: 'spike' }),
        sF: M('비말 돌진', 'tackle', 17, 8, 26, 29, 'm', 1.35, -7, 'ws', { mv: 2.0, fx: 'spike' }),
        sB: M('ACE2 결속', 'grab', 13, 4, 27, 42, 't', 1.1, 0, 0, { mv: 0.5, cg: 1 }),
        sD: M('변이 스윕', 'sweep', 19, 5, 31, 20, 'l', 1.45, -21, 'trip', { crouch: 1, crush: 'h', w: 0.7, fx: 'arc' }),
        sU: M('왕관 박치기', 'headb', 16, 5, 28, 20, 'm', 1.15, -13, 'L', { mv: 0.5, fx: 'spike' }) },
      ra: '팬데믹 왕관', hs: '스파이크 폭발' },
    fl: { name: '인플루엔자', en: 'INFLUENZA', side: 'pathogen', st: 'kick', col: '#5ae070', c2: '#eaffb0', spd: 1.18, pw: 0.92, wt: 0.92, blurb: '가장 빠른 닌자. 옆으로 순간이동해서 빈틈을 노려요.', tag: ['속도', '순간이동'],
      mv: {
        sN: M('항원 변이 연무', 'kickRush', 12, 20, 24, 26, 'm', 1.35, -11, 'kd', { hits: [0, 7, 13, 20], mv: 1.0, fx: 'wind' }),
        sF: M('그림자 질주', 'fknee', 15, 5, 24, 24, 'm', 1.5, -5, 'ws', { mv: 2.1, fx: 'wind' }),
        sB: M('재조합 순간이동', 'roundK', 22, 4, 25, 23, 'h', 1.35, -4, 'spin', { warp: 1, w: 0.7, home: 1, fx: 'smoke' }),
        sD: M('슬라이딩', 'slideK', 17, 7, 28, 17, 'l', 1.4, -17, 'trip', { mv: 1.4, crouch: 1, crush: 'h', fx: 'wind' }),
        sU: M('공중제비 차기', 'flipK', 15, 6, 32, 19, 'm', 1.25, -16, 'L', { hop: 1, fx: 'wind' }) },
      ra: '계절 대유행', hs: '뉴라미니데이스 절단' },
    hv: { name: 'HIV', en: 'HIV-1', side: 'pathogen', st: 'claw', col: '#ff2a5a', c2: '#e8c0ff', spd: 1.12, pw: 0.94, wt: 0.93, blurb: '쌍단검 암살자. 히트 상태에서 체력을 빼앗아요.', tag: ['암살', '흡수'], drain: 1,
      mv: {
        sN: M('역전사 난도질', 'clawRush', 12, 20, 24, 27, 'm', 1.4, -11, 'kd', { hits: [0, 5, 10, 15, 20], mv: 0.9, fx: 'slash' }),
        sF: M('CD4 관통', 'clawD', 15, 4, 25, 25, 'm', 1.55, -7, 'ws', { mv: 1.9, fx: 'slash' }),
        sB: M('잠복 역습', 'spinS', 21, 5, 24, 22, 'm', 1.45, -6, 'spin', { warp: 1, home: 1, w: 0.9, fx: 'smoke' }),
        sD: M('면역 결핍 베기', 'lowS', 16, 4, 27, 16, 'l', 1.4, -13, 4, { crouch: 1, crush: 'h', w: 0.5, fx: 'slash' }),
        sU: M('쌍단검 승천', 'clawU', 14, 5, 30, 18, 'm', 1.25, -14, 'L', { hop: 1, fx: 'slash' }) },
      ra: '면역 체계 붕괴', hs: '프로바이러스 방출' },
    ms: { name: 'MRSA', en: 'STAPH. AUREUS', side: 'pathogen', st: 'heavy', col: '#e8b020', c2: '#d8ff80', spd: 0.9, pw: 1.12, wt: 1.22, blurb: '황금 포도알 주먹의 싸움꾼. 항생제 내성 덕분에 잘 버텨요.', tag: ['맷집', '주먹'],
      mv: {
        sN: M('포도송이 난타', 'rush', 14, 18, 26, 31, 'm', 1.35, -10, 'kd', { hits: [0, 6, 12, 18], mv: 0.8, fx: 'spark' }),
        sF: M('내성 어깨치기', 'tackle', 18, 8, 26, 29, 'm', 1.3, -7, 'ws', { mv: 1.8, armor: 1, fx: 'beam' }),
        sB: M('농포 내려찍기', 'hammer', 21, 4, 28, 30, 'm', 1.35, -10, 'tb', { armor: 1, mv: 0.5, fx: 'quake' }),
        sD: M('황금 지진', 'groundP', 22, 5, 30, 22, 'l', 1.8, -15, 'trip', { w: 1.1, fx: 'quake' }),
        sU: M('포도알 어퍼', 'upperR', 16, 5, 29, 21, 'm', 1.25, -14, 'L', { fx: 'rise' }) },
      ra: '다제내성 대난동', hs: '독소 폭발' },
    eb: { name: '에볼라', en: 'EBOLA VIRUS', side: 'pathogen', st: 'whip', col: '#ff6a1a', c2: '#ffe060', spd: 0.98, pw: 1.05, wt: 1, blurb: '채찍으로 중거리를 지배해요. 상대를 끌어당기는 기술이 있어요.', tag: ['채찍', '중거리'],
      mv: {
        sN: M('필로 연속 채찍', 'whipX', 16, 20, 27, 27, 'm', 2.3, -12, 'kd', { hits: [0, 10, 20], mv: 0.3, fx: 'whip' }),
        sF: M('끌어오기', 'whipH', 19, 5, 24, 18, 'm', 2.6, -10, 'pull', { mv: 0, fx: 'whip' }),
        sB: M('회오리 채찍', 'spinS', 19, 7, 27, 23, 'h', 2.1, -7, 'spin', { home: 1, w: 1.5, fx: 'whip' }),
        sD: M('발목 감기', 'whipD', 20, 5, 30, 17, 'l', 2.2, -18, 'trip', { crush: 'h', w: 0.5, fx: 'whip' }),
        sU: M('출혈열 어퍼', 'upperR', 16, 5, 30, 20, 'm', 1.3, -14, 'L', { fx: 'fire' }) },
      ra: '치사율 90%', hs: '혈관 붕괴' },
    ec: { name: 'O157 대장균', en: 'E. COLI O157:H7', side: 'pathogen', st: 'kick', col: '#5ae04a', c2: '#f0ff70', spd: 1.08, pw: 1, wt: 1, blurb: '편모 회전력으로 차는 킥복서. 발차기가 길고 빨라요.', tag: ['발차기', '압박'],
      mv: {
        sN: M('편모 연속차기', 'kickRush', 13, 22, 25, 29, 'm', 1.5, -11, 'kd', { hits: [0, 8, 15, 22], mv: 0.9, fx: 'arc' }),
        sF: M('시가독소 돌진킥', 'sideK', 17, 6, 26, 28, 'm', 1.7, -7, 'ws', { mv: 1.8, fx: 'beam' }),
        sB: M('편모 회오리', 'spinK', 16, 6, 26, 25, 'h', 1.5, -4, 'spin', { home: 1, w: 1.3, fx: 'arc' }),
        sD: M('장 슬라이딩', 'slideK', 18, 7, 29, 18, 'l', 1.5, -18, 'trip', { mv: 1.3, crouch: 1, crush: 'h', fx: 'arc' }),
        sU: M('회전 승천각', 'flipK', 16, 6, 32, 20, 'm', 1.3, -16, 'L', { hop: 1, fx: 'rise' }) },
      ra: '용혈성 백열각', hs: '독소 돌려차기' },
    sa: { name: '살모넬라', en: 'SALMONELLA', side: 'pathogen', st: 'spear', col: '#ffa02c', c2: '#ffe04a', spd: 1.04, pw: 0.97, wt: 0.97, blurb: '3형 분비 독침으로 찔러요. 독침에 맞으면 체력이 조금씩 닳아요.', tag: ['독', '창'],
      mv: {
        sN: M('분비계 연속 찌르기', 'triT', 15, 20, 26, 24, 'm', 2.1, -12, 'kd', { hits: [0, 7, 14, 20], mv: 0.5, dot: 10, fx: 'pierce' }),
        sF: M('독침 돌격', 'thrustD', 17, 5, 27, 25, 'm', 2.1, -9, 'ws', { mv: 1.9, dot: 8, fx: 'pierce' }),
        sB: M('편모 휘돌리기', 'spinS', 18, 7, 26, 22, 'm', 1.95, -8, 'kd', { home: 1, w: 1.4, fx: 'arc' }),
        sD: M('식중독 하단침', 'lowS', 19, 4, 29, 14, 'l', 1.95, -15, 3, { crouch: 1, crush: 'h', w: 0.5, dot: 8, fx: 'pierce' }),
        sU: M('독안개 도약', 'fknee', 18, 5, 26, 20, 'm', 1.35, -9, 'L', { mv: 1.0, hop: 1, fx: 'smoke' }) },
      ra: '장티푸스 폭주', hs: '독소 주입' },
    pl: { name: '말라리아 원충', en: 'PLASMODIUM', side: 'pathogen', st: 'blade', col: '#ff4a4a', c2: '#fff0cc', spd: 1.03, pw: 1.03, wt: 1.02, blurb: '낫을 휘두르는 해골 악귀. 하단과 중단을 섞어 흔들어요.', tag: ['낫', '심리전'],
      mv: {
        sN: M('적혈구 수확', 'triS', 14, 22, 26, 29, 'm', 1.7, -12, 'kd', { hits: [0, 11, 22], mv: 0.8, fx: 'slash' }),
        sF: M('열발작 돌진', 'slashD', 18, 4, 27, 28, 'm', 1.75, -8, 'ws', { mv: 1.7, fx: 'fire' }),
        sB: M('사신의 회전낫', 'spinS', 17, 6, 27, 24, 'h', 1.75, -5, 'spin', { home: 1, w: 1.3, fx: 'slash' }),
        sD: M('밑동 수확', 'lowS', 20, 4, 30, 20, 'l', 1.7, -20, 'trip', { crouch: 1, crush: 'h', w: 0.6, fx: 'slash' }),
        sU: M('뿔 들이받기', 'headb', 16, 5, 29, 20, 'm', 1.2, -14, 'L', { mv: 0.6, fx: 'spike' }) },
      ra: '사흘열의 밤', hs: '간세포 폭발' }
  };
  const ORDER = ['nk', 'tc', 'ne', 'mp', 'bc', 'dc', 'eo', 'mc', 'cv', 'fl', 'hv', 'ms', 'eb', 'ec', 'sa', 'pl'];
  const RIVAL = { nk: 'cv', cv: 'nk', tc: 'fl', fl: 'tc', ne: 'hv', hv: 'ne', mp: 'ms', ms: 'mp', bc: 'eb', eb: 'bc', dc: 'ec', ec: 'dc', eo: 'sa', sa: 'eo', mc: 'pl', pl: 'mc' };
  for (const k of ORDER) {
    const c = CH[k]; c.key = k; const t = common(c.st);
    for (const q in c.mv) { const m = c.mv[q]; m.sig = q; t[q] = m; }
    t.hs = M(c.hs, c.st === 'blade' || c.st === 'spear' ? 'slashD' : c.st === 'claw' ? 'clawX' : c.st === 'whip' ? 'whipD' : c.st === 'kick' ? 'flipK' : 'hammer', 17, 5, 28, 42, 'm', 2.1, -3, 'ws', { w: 0.9, mv: 1.2, armor: 1, fx: 'big', smash: 1 });
    t.ra = M(c.ra, 'raStart', 20, 5, 34, 58, 'm', 1.7, -18, 'ra', { w: 0.6, mv: 1.0, armor: 1, fx: 'big', rage: 1 });
    for (const q in t) t[q].id = q;
    c.t = t;
  }
  const STAGES = [
    { id: 's1', name: '혈관 고속도로', en: 'BLOODSTREAM' }, { id: 's2', name: '폐포 호흡실', en: 'ALVEOLI' }, { id: 's3', name: '림프절 사령부', en: 'LYMPH NODE' },
    { id: 's4', name: '장 점막 협곡', en: 'VILLI CANYON' }, { id: 's5', name: '골수 용광로', en: 'BONE MARROW' }];
  root.BF_DATA = { CH, ORDER, RIVAL, STAGES, STYLES };
})(typeof window !== 'undefined' ? window : globalThis);
