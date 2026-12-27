/* 바이오 파이터즈 3D — 캐릭터와 기술 자료
   캐릭터 25명: 기본 기술은 모두 맨손, 무기는 각성·필살기·최후의 일격에서만 씀
   방향: f 앞, b 뒤, d 아래, u 위, ff 대시 중, ws 일어서며, ss 횡이동 중 / 버튼: 1 왼손 2 오른손 3 왼발 4 오른발
   판정: h 상단(앉으면 피함) m 중단(앉아 막기 불가) s 특수 중단(둘 다 막힘) l 하단(서서 막기 불가) */
(function (root) {
  'use strict';
  // 기술 하나: 이름, 동작, 발동, 지속, 후딜, 피해, 판정, 거리, 가드 이득, 맞았을 때(숫자=이득, 글자=효과), 그 밖
  const M = (n, a, st, ac, rc, dmg, lv, r, bl, ht, o) => Object.assign({ n, a, st, ac, rc, dmg, lv, r, bl, ht, w: 0.3, mv: 0.25 }, o || {});

  /* 맨손 싸움 방식: 같은 버튼이라도 방식마다 동작이 다름. sp 발동 보정, r2 팔 거리, kr 다리 거리 */
  const STYLES = {
    box:   { p1: 'jabL', p2: 'jabR', k3: 'frontL', k4: 'roundK', f1: 'hookL', f2: 'overR', b1: 'backfist', b2: 'hay', mid: 'bodyR', up: 'upperR', big: 'overR', knee: 'knee', low: 'lowK', sweep: 'sweep', side: 'sideK', spin: 'spinK', push: 'frontK', hop: 'hopK', dash: 'bodyL', rush: 'overR', ws1: 'upperL', nn: ['잽', '스트레이트', '보디블로', '어퍼컷'] },
    kick:  { p1: 'jabL', p2: 'jabR', k3: 'frontL', k4: 'roundK', f1: 'palmL', f2: 'backfist', b1: 'heelK', b2: 'axeK', mid: 'elbow', up: 'legLift', big: 'axeK', knee: 'kneeL', low: 'lowK', sweep: 'sweep', side: 'stepK', spin: 'spinK', push: 'frontK', hop: 'fflip', dash: 'elbow', rush: 'sideK', ws1: 'elbowU', kr: 0.1, nn: ['가벼운 잽', '스트레이트', '팔꿈치', '올려차기'] },
    heavy: { p1: 'jabL', p2: 'hookR', k3: 'frontL', k4: 'frontK', f1: 'hookL', f2: 'lariat', b1: 'backfist', b2: 'hammer', mid: 'bodyR', up: 'upperR', big: 'hammer', knee: 'knee', low: 'stomp', sweep: 'sweep', side: 'frontK', spin: 'backfist', push: 'frontK', hop: 'knee', dash: 'headb', rush: 'hay', ws1: 'elbowU', sp: 2, r2: 0.12, nn: ['큰 잽', '큰 훅', '배 치기', '올려치기'] },
    sumo:  { p1: 'slapL', p2: 'slapR', k3: 'kneeL', k4: 'frontK', f1: 'slapL', f2: 'slapR', b1: 'backfist', b2: 'dpalm', mid: 'belly', up: 'palmU', big: 'dpalm', knee: 'knee', low: 'stomp', sweep: 'sweep', side: 'belly', spin: 'hipB', push: 'frontK', hop: 'seat', dash: 'headb', rush: 'belly', ws1: 'palmUL', sp: 2, r2: 0.08, nn: ['손바닥 치기', '밀어 치기', '배치기', '턱 올려치기'] },
    palm:  { p1: 'palmL', p2: 'palmR', k3: 'frontL', k4: 'crescR', f1: 'chopL', f2: 'palmR', b1: 'backfist', b2: 'dpalm', mid: 'palmL', up: 'palmU', big: 'dpalm', knee: 'kneeL', low: 'lowL', sweep: 'sweep', side: 'sideK', spin: 'spinK', push: 'frontK', hop: 'crescR', dash: 'dkElb', rush: 'dpalm', ws1: 'palmUL', nn: ['장타', '뻗은 장타', '밀어 장', '올려 장'] },
    cqc:   { p1: 'spearL', p2: 'palmR', k3: 'kneeL', k4: 'roundK', f1: 'chopL', f2: 'chopR', b1: 'elbowL', b2: 'elbowD', mid: 'elbow', up: 'elbowU', big: 'elbowD', knee: 'knee', low: 'lowL', sweep: 'sweep', side: 'sideK', spin: 'heelK', push: 'frontK', hop: 'fknee', dash: 'elbow', rush: 'palmR', ws1: 'elbowUL', nn: ['손끝 찌르기', '손바닥 치기', '팔꿈치', '팔꿈치 올려치기'] },
    noble: { p1: 'spearL', p2: 'spearR', k3: 'frontL', k4: 'stepK', f1: 'chopL', f2: 'chopR', b1: 'backfist', b2: 'heelK', mid: 'palmL', up: 'palmU', big: 'chopR', knee: 'kneeL', low: 'lowL', sweep: 'sweep', side: 'stepK', spin: 'heelK', push: 'frontK', hop: 'crescR', dash: 'spearR', rush: 'stepK', ws1: 'palmUL', r2: 0.06, kr: 0.06, nn: ['손날 찌르기', '긴 찌르기', '밀어내기', '올려 베는 손'] },
    beast: { p1: 'clawL', p2: 'clawR', k3: 'kneeL', k4: 'spinK', f1: 'swipeL', f2: 'clawR', b1: 'swipeR', b2: 'pounce', mid: 'bite', up: 'clawU', big: 'clawD', knee: 'knee', low: 'swipeL', sweep: 'swipeR', side: 'pounce', spin: 'spinK', push: 'dropK', hop: 'fflip', dash: 'bite', rush: 'pounce', ws1: 'clawU', nn: ['할퀴기', '긁기', '물어뜯기', '올려 할퀴기'] },
    drunk: { p1: 'flailL', p2: 'dkCup', k3: 'frontL', k4: 'dkKick', f1: 'dkCupL', f2: 'hay', b1: 'backfist', b2: 'dkElb', mid: 'dkElb', up: 'elbowU', big: 'flailR', knee: 'kneeL', low: 'lowL', sweep: 'sweep', side: 'dkKick', spin: 'spinK', push: 'frontK', hop: 'dkKick', dash: 'dkElb', rush: 'headb', ws1: 'elbowU', nn: ['휘청 주먹', '술잔 주먹', '넘어지는 팔꿈치', '비틀 올려치기'] },
    crane: { p1: 'beakL', p2: 'beakR', k3: 'crescL', k4: 'crescR', f1: 'beakL', f2: 'wingD', b1: 'backfist', b2: 'craneK', mid: 'wingD', up: 'craneK', big: 'wingD', knee: 'kneeL', low: 'lowL', sweep: 'sweep', side: 'stepK', spin: 'heelK', push: 'frontK', hop: 'craneK', dash: 'wingD', rush: 'fknee', ws1: 'craneK', kr: 0.06, nn: ['부리 쪼기', '깊이 쪼기', '날개 치기', '학 차기'] },
    snake: { p1: 'snakeL', p2: 'snakeR', k3: 'frontL', k4: 'crescR', f1: 'snakeL', f2: 'snakeR', b1: 'backfist', b2: 'dkElb', mid: 'snakeL', up: 'palmU', big: 'snakeR', knee: 'kneeL', low: 'lowL', sweep: 'sweep', side: 'sideK', spin: 'spinK', push: 'frontK', hop: 'crescR', dash: 'snakeR', rush: 'headb', ws1: 'palmUL', r2: 0.14, nn: ['뱀 물기', '깊이 물기', '감아 찌르기', '독니 올려치기'] },
    brawl: { p1: 'jabL', p2: 'hay', k3: 'frontL', k4: 'frontK', f1: 'hookL', f2: 'hay', b1: 'backfist', b2: 'headb', mid: 'headb', up: 'upperR', big: 'elbowD', knee: 'knee', low: 'lowK', sweep: 'sweep', side: 'dropK', spin: 'spinK', push: 'frontK', hop: 'knee', dash: 'tackle', rush: 'lariat', ws1: 'elbowU', sp: 1, r2: 0.06, nn: ['막 잽', '휘두르기', '박치기', '퍼올리기'] }
  };
  function common(style) {
    const S = STYLES[style], s = S.sp || 0, R = S.r2 || 0, K = S.kr || 0, N = S.nn;
    return {
      '1': M(N[0], S.p1, 10, 2, 16, 5, 'h', 1.0 + R * 0.5, 1, 8, {}),
      '1,2': M(N[0] + ' → ' + N[1], S.p2, 10, 2, 19, 8, 'h', 1.1 + R, -1, 6, {}),
      '2': M(N[1], S.p2, 11 + (s >> 1), 2, 19, 9, 'h', 1.15 + R, 0, 6, {}),
      '3': M('앞차기', S.k3, 15, 3, 21, 14, 'm', 1.25 + K, -7, 4, {}),
      '4': M('높은 차기', S.k4, 13, 3, 24, 17, 'h', 1.3 + K, -8, 5, { ch: 'L', w: 0.4 }),
      'f1': M('앞손 큰 타격', S.f1, 13, 3, 20, 13, 'h', 1.08 + R, -2, 6, { w: 0.42 }),
      'f2': M('뒷손 강타', S.f2, 16 + s, 3, 25, 20, 'h', 1.2 + R, -4, 'kd', { ch: 'spin', w: 0.42, mv: 0.4 }),
      'f3': M('밀어내는 일격', S.side, 18, 3, 26, 20, 'm', 1.5 + K, -9, 'ws', { mv: 0.5 }),
      'f4': M('돌며 치기', S.spin, 19, 4, 26, 21, 'm', 1.35 + K, -8, 'kd', { mv: 0.45, home: 1, w: 0.9 }),
      'b1': M('옆으로 쓸기', S.b1, 14, 3, 21, 14, 'h', 1.15, -3, 6, { home: 1, w: 0.9, ch: 'kd' }),
      'b2': M('버티며 강타', S.b2, 20 + s, 3, 28, 23, 'm', 1.25 + R, -12, 'kd', { armor: 1, mv: 0.45 }),
      'b3': M('무릎 치기', S.knee, 15, 3, 23, 16, 'm', 1.05, -7, 4, { mv: 0.4 }),
      'b4': M('돌려차기', S.spin, 16, 4, 25, 19, 'h', 1.3 + K, -6, 'kd', { home: 1, w: 1.0 }),
      'd1': M('앉아 치기', 'dJab', 10, 2, 17, 5, 's', 1.0, -5, 5, { crouch: 1, crush: 'h' }),
      'd2': M('앉아 강타', 'dJab', 12, 2, 20, 8, 's', 1.05, -4, 4, { crouch: 1, crush: 'h' }),
      'd3': M('낮은 차기', S.low, 16, 3, 23, 10, 'l', 1.2 + K, -13, 1, { crush: 'h' }),
      'd4': M('쓸어차기', S.sweep, 20, 4, 32, 17, 'l', 1.35 + K, -24, 'trip', { crouch: 1, crush: 'h', w: 0.5 }),
      'df1': M(N[2], S.mid, 13 + (s >> 1), 3, 19, 11, 'm', 1.12 + R, -3, 5, {}),
      'df2': M(N[3], S.up, 15 + s, 3, 25, 14, 'm', 1.12 + R * 0.5, -12, 'L', { mv: 0.35 }),
      'df3': M('올려 무릎', S.knee, 14, 3, 22, 15, 'm', 1.1, -6, 5, { mv: 0.4 }),
      'df4': M('밀어차기', S.push, 14, 3, 21, 13, 'm', 1.3 + K, -6, 4, {}),
      'db3': M('발목 치기', S.low, 15, 3, 22, 8, 'l', 1.15 + K, -12, 2, { crouch: 1, crush: 'h' }),
      'u3': M('뛰어 차기', 'hopK', 18, 4, 24, 18, 'm', 1.3 + K, -8, 'kd', { hop: 1, mv: 0.6 }),
      'u4': M('뛰어 띄우기', S.hop, 16, 4, 26, 13, 'm', 1.2 + K, -13, 'L', { hop: 1, mv: 0.4 }),
      'ff1': M('파고들기', S.dash, 16, 3, 22, 18, 'm', 1.25 + R, -5, 'kd', { mv: 0.9 }),
      'ff2': M('달려들어 강타', S.rush, 17 + s, 3, 25, 23, 'm', 1.3 + R, -7, 'ws', { mv: 1.0 }),
      'ff3': M('뛰어 무릎', 'fknee', 20, 4, 24, 25, 'm', 1.3, 4, 'ws', { mv: 1.3, hop: 1 }),
      'ff4': M('돌진 차기', S.side === 'belly' ? 'tackle' : 'sideK', 18, 4, 25, 23, 'm', 1.55 + K, -6, 'ws', { mv: 1.1 }),
      'ws1': M('일어서며 치기', S.ws1, 13, 3, 20, 14, 'm', 1.05, -5, 5, {}),
      'ws2': M('일어서며 띄우기', S.up, 14 + s, 3, 25, 15, 'm', 1.12 + R * 0.5, -12, 'L', { mv: 0.3 }),
      'ws3': M('일어서며 무릎', S.knee, 15, 3, 23, 18, 'm', 1.1, -8, 'kd', { mv: 0.35 }),
      'ws4': M('일어서며 차기', S.k3, 11, 3, 21, 14, 'm', 1.25 + K, -5, 6, {}),
      'ss2': M('비켜서 강타', S.big, 17 + s, 3, 24, 20, 'm', 1.2 + R, -8, 'kd', { mv: 0.4, w: 0.5 }),
      'ss4': M('비켜서 하단', S.sweep, 19, 3, 28, 15, 'l', 1.3 + K, -16, 4, { crouch: 1, crush: 'h', w: 0.5 }),
      'j1': M('점프 주먹', 'jumpP', 8, 6, 14, 14, 'm', 1.05, -2, 6, { air: 1 }),
      'j4': M('점프 차기', 'jumpK', 9, 7, 14, 18, 'm', 1.25, -4, 'kd', { air: 1 }),
      'wu3': M('기상 하단', 'sweep', 18, 4, 28, 10, 'l', 1.25, -20, 'trip', { crouch: 1, crush: 'h', w: 0.6 }),
      'wu4': M('기상 중단', 'sideK', 18, 4, 26, 14, 'm', 1.35, -14, 'kd', { mv: 0.4 }),
      'th': M('잡기', 'grab', 12, 3, 24, 34, 't', 0.95, 0, 0, { mv: 0.35 }),
      'hb': M('각성', 'roar', 16, 5, 24, 12, 'm', 1.7, 2, 'kd', { armor: 1, w: 1.2, fx: 'burst', heat: 1 })
    };
  }
  /* 연속기 조각의 기본값. 글자 하나 = 성격 */
  const KIND = {
    j: [10, 2, 18, 7, 'h', 1.1, -2, 6], f: [12, 2, 20, 9, 'm', 1.14, -5, 5], m: [15, 3, 23, 14, 'm', 1.2, -9, 3], M: [17, 3, 25, 19, 'm', 1.28, -11, 'kd'], h: [14, 3, 24, 18, 'h', 1.28, -8, 'kd'], H: [12, 3, 22, 12, 'h', 1.2, -5, 5],
    l: [16, 3, 24, 10, 'l', 1.22, -12, 1], t: [20, 4, 30, 15, 'l', 1.32, -20, 'trip'], L: [17, 3, 27, 15, 'm', 1.18, -14, 'L'], s: [16, 3, 25, 17, 'h', 1.22, -6, 'spin'], w: [19, 3, 27, 21, 'm', 1.38, -10, 'ws'], T: [18, 3, 26, 18, 'm', 1.24, -10, 'tb']
  };
  const mvOf = { m: 0.3, M: 0.45, w: 0.6, L: 0.35, T: 0.4, h: 0.35, s: 0.35, f: 0.3 };
  /* 캐릭터 한 명 만들기. X: 고유 연속기 [입력, 이름, 동작, 성격, 덧붙임] / G: 기본 기술 바꾸기 / S: 필살기 5개 */
  const W1 = { wp: 1 };   // 무기를 꺼내 쓰는 필살기
  const F = (o) => { const mv = {}; for (const [q, n, a, st, ac, rc, d, lv, r, bl, ht, e] of o.S) mv[q] = M(n, a, st, ac, rc, d, lv, r, bl, ht, Object.assign({}, e)); o.mv = mv; return o; };
  const lowW = { crouch: 1, crush: 'h', w: 0.6, wp: 1 };
  const CH = {
    /* ── 우리 몸의 세포 13명 ── */
    neutrophil: F({ name: '호중구', en: 'NEUTROPHIL', side: 'immune', st: 'palm', hold: 'blade', tool: '검', col: '#35c4dc', c2: '#e6fbff', spd: 1.05, pw: 1.1, wt: 1, blurb: '가장 먼저 달려오는 검사. 손바닥 치기와 발차기를 매끄럽게 이어요. 처음 하는 사람에게 좋아요.', tag: ['정석', '균형'],
      G: { f2: { a: 'overR' }, df1: { a: 'bodyR' } },
      X: [['1,2,1', '밀물 삼연장', 'palmL', 'f'], ['1,2,1,2', '밀물 연환 장타', 'dpalm', 'w'], ['1,2,4', '장타 돌려차기', 'roundK', 'h'], ['2,1', '되감기 손날', 'chopL', 'H'], ['2,1,2', '되감기 올려 장', 'palmU', 'L'], ['3,4', '이단 앞차기', 'roundK', 'h'], ['3,4,3', '삼단 발놀림', 'lowL', 'l'], ['df1,2', '보디 두 번', 'palmR', 'H'], ['df1,4', '보디 발목', 'lowK', 'l'], ['f1,2', '손날 내려 장', 'dpalm', 'M']],
      S: [['sN', '과립 삼연참', 'triS', 14, 22, 26, 29, 'm', 1.75, -12, 'kd', { hits: [0, 11, 22], mv: 0.8, fx: 'slash', wp: 1 }], ['sF', '탐식 돌진검', 'thrustD', 17, 4, 28, 29, 'm', 1.9, -9, 'ws', { mv: 1.9, fx: 'slash', wp: 1 }], ['sB', '원형 방어진', 'spinS', 18, 6, 27, 25, 'm', 1.75, -8, 'kd', { home: 1, w: 1.3, fx: 'slash', wp: 1 }], ['sD', 'NETs 그물', 'plant', 20, 5, 30, 18, 'l', 1.9, -17, 'trip', { w: 1.1, fx: 'web', wp: 1 }], ['sU', '물보라 승천', 'slashU', 15, 5, 32, 19, 'm', 1.6, -15, 'L', { hop: 1, fx: 'slash', wp: 1 }]],
      ra: '호중구 총출동', hs: '활성산소 대절단', hsA: 'slashD', raS: ['slashH', 'slashH2', 'slashU', 'spinS', 'slashD', 'slashU', 'thrustD'] }),
    nk: F({ name: 'NK세포', en: 'NATURAL KILLER', side: 'immune', st: 'cqc', hold: 'twin', tool: '쌍단검', col: '#b04ae6', c2: '#f3dcff', spd: 1.14, pw: 0.87, wt: 0.95, blurb: '그림자처럼 파고드는 암살자. 급소를 빠르게 찌르고 뒤로 돌아가요.', tag: ['속도', '암살'],
      G: { '4': { a: 'heelK' }, b2: { a: 'heelK', armor: 0, st: 17 } },
      X: [['1,1', '급소 두 번', 'spearR', 'j'], ['1,1,1', '급소 세 번', 'spearL', 'j'], ['1,1,1,2', '급소 사연격', 'elbowU', 'L'], ['1,2,3', '무릎 붙이기', 'kneeL', 'm'], ['1,2,4', '목 노려 차기', 'heelK', 's'], ['2,4', '손끝 하단', 'lowK', 'l'], ['2,4,4', '하단 상단', 'roundK', 'h'], ['f1,1', '손날 왕복', 'backfist', 'H'], ['f1,1,2', '손날 숨통 끊기', 'chopR', 'M'], ['df1,2', '팔꿈치 찌르기', 'spearR', 'j'], ['df1,2,3', '팔꿈치 삼단', 'kneeL', 'M']],
      S: [['sN', '퍼포린 난도질', 'clawRush', 12, 20, 24, 27, 'm', 1.45, -11, 'kd', { hits: [0, 5, 10, 15, 20], mv: 0.9, fx: 'claw', wp: 1 }], ['sF', '그랜자임 관통', 'clawD', 15, 4, 25, 26, 'm', 1.6, -7, 'ws', { mv: 2.0, fx: 'slash', wp: 1 }], ['sB', '그림자 뒤치기', 'clawX', 21, 4, 24, 23, 'm', 1.45, -6, 'spin', { warp: 1, home: 1, w: 0.9, fx: 'smoke', wp: 1 }], ['sD', '발목 끊기', 'lowS', 16, 4, 27, 16, 'l', 1.45, -13, 4, { crouch: 1, crush: 'h', w: 0.5, fx: 'slash', wp: 1 }], ['sU', '쌍날 승천', 'clawU', 14, 5, 30, 18, 'm', 1.3, -14, 'L', { hop: 1, fx: 'claw', wp: 1 }]],
      ra: '자연살해 만월', hs: '세포자멸 선고', hsA: 'clawX', raS: ['clawL', 'clawR', 'clawL', 'clawU', 'clawR', 'spinS', 'clawX'] }),
    adi: F({ name: '지방세포', en: 'ADIPOCYTE', side: 'immune', st: 'sumo', hold: 'shield', tool: '지질 방패', col: '#ffb52e', c2: '#fff0c0', spd: 0.86, pw: 0.86, wt: 1.24, blurb: '든든한 장사. 손바닥으로 밀어내고 배로 받아쳐요. 맞아도 잘 버텨요.', tag: ['맷집', '밀치기'],
      G: { df1: { armor: 0 }, f3: { armor: 1, st: 20 }, ff4: { armor: 1, st: 19 } },
      X: [['1,2,1', '연속 밀치기', 'slapL', 'f'], ['1,2,1,2', '연속 밀치기 네 번', 'slapR', 'f'], ['1,2,1,2,1', '천 번 밀치기', 'dpalm', 'w'], ['2,2', '밀고 배치기', 'belly', 'w'], ['f1,2', '턱 밀어 올리기', 'palmU', 'L'], ['df1,1', '배치기 짓누르기', 'elbowD', 'T'], ['3,2', '무릎 밀치기', 'dpalm', 'M'], ['b1,4', '돌아 엉덩이', 'hipB', 'w', { r: 1.25 }], ['d3,4', '발 구르고 깔기', 'seat', 'M', { hop: 1 }]],
      S: [['sN', '지질 장벽', 'shB', 16, 5, 25, 26, 'm', 1.45, -5, 'ws', { mv: 0.9, armor: 1, fx: 'big', wp: 1 }], ['sF', '저장고 돌진', 'shB', 20, 9, 28, 28, 'm', 1.4, -7, 'ws', { mv: 2.1, armor: 1, fx: 'beam', wp: 1 }], ['sB', '포근한 압박', 'grab', 14, 4, 28, 42, 't', 1.15, 0, 0, { mv: 0.5, cg: 1 }], ['sD', '출렁이는 땅', 'shD', 22, 5, 30, 24, 'l', 1.8, -15, 'trip', { w: 1.1, fx: 'quake', wp: 1 }], ['sU', '방패 올려치기', 'shU', 16, 5, 30, 21, 'm', 1.3, -14, 'L', { fx: 'rise', wp: 1 }]],
      ra: '영양 대방출', hs: '지방 산사태', hsA: 'shD', raS: ['shB', 'shS', 'shU', 'shB', 'shS', 'shD', 'shB'] }),
    rbc: F({ name: '적혈구', en: 'RED BLOOD CELL', side: 'immune', st: 'kick', hold: 'ring', tool: '산소 고리', col: '#ff4a34', c2: '#ffe0d6', spd: 1.16, pw: 0.91, wt: 0.95, blurb: '온몸을 도는 배달부. 가벼운 발놀림과 연속 발차기가 특기예요.', tag: ['발차기', '속도'],
      X: [['1,2,3', '잽잽 앞차기', 'frontL', 'm'], ['1,2,3,4', '배달 사연격', 'spinK', 'h', { home: 1 }], ['3,3', '연속 차기 둘', 'roundL', 'f'], ['3,3,3', '연속 차기 셋', 'stepL', 'H'], ['3,3,3,4', '연속 차기 끝내기', 'fflip', 'T', { hop: 1 }], ['4,3', '좌우 하이킥', 'heelL', 'h'], ['4,4', '높고 낮게', 'sweep', 't'], ['f1,4', '밀고 돌려차기', 'roundK', 'h'], ['df1,4', '팔꿈치 이단 앞차기', 'legLift', 'L'], ['d3,3', '발목 두 번', 'lowL', 'l'], ['d3,3,4', '발목 두 번 높이', 'heelK', 's']],
      S: [['sN', '산소 삼연투', 'slashH2', 15, 18, 25, 26, 'm', 2.6, -12, 'kd', { hits: [0, 9, 18], w: 0.32, mv: 0.2, fx: 'ring', wp: 1, seq: ['thr', 'slashH2', 'thr'] }], ['sF', '특급 배송', 'fknee', 16, 5, 24, 25, 'm', 1.5, -4, 'ws', { mv: 2.2, hop: 1, fx: 'beam' }], ['sB', '순환 고리', 'spinS', 16, 7, 25, 23, 'h', 1.7, -4, 'spin', { home: 1, w: 1.4, fx: 'ring', wp: 1 }], ['sD', '미끄럼 배달', 'slideK', 17, 7, 28, 17, 'l', 1.45, -17, 'trip', { mv: 1.5, crouch: 1, crush: 'h', fx: 'wind' }], ['sU', '헤모글로빈 공중제비', 'flipK', 15, 6, 32, 20, 'm', 1.3, -16, 'L', { hop: 1, fx: 'rise' }]],
      ra: '온몸 한 바퀴', hs: '산소 폭주', hsA: 'thr', raS: ['roundL', 'roundK', 'slashH', 'spinK', 'slashH2', 'flipK', 'thr'] }),
    memb: F({ name: '기억 B세포', en: 'MEMORY B CELL', side: 'immune', st: 'palm', hold: 'pole', tool: '항체 지팡이', col: '#5f74d8', c2: '#e2e8ff', spd: 0.97, pw: 1.21, wt: 1, blurb: '한 번 본 공격은 잊지 않는 노련한 전술가. 흘려 내고 되받아쳐요.', tag: ['반격', '견제'],
      G: { df1: { st: 12, dmg: 12 }, d3: { dmg: 12 }, b1: { a: 'chopR', st: 13 }, b2: { a: 'palmR', st: 18, ht: 'ws' } },
      X: [['1,1', '짚고 짚기', 'palmL', 'j'], ['1,1,2', '짚고 밀기', 'dpalm', 'M'], ['1,2,3', '두 장타 발등', 'lowL', 'l'], ['2,3', '밀고 차올리기', 'crescL', 'L'], ['f1,2', '손날 되감기', 'backfist', 's'], ['df1,1', '장타 두 번', 'palmUL', 'f'], ['df1,1,2', '기억의 삼장', 'palmR', 'w'], ['b1,2', '흘려 넘기기', 'palmU', 'L'], ['4,1', '차고 손날', 'chopL', 'M']],
      S: [['sN', '항체 광선', 'cast', 20, 5, 28, 23, 'm', 4.2, -13, 'kd', { w: 0.28, mv: 0, fx: 'ray', wp: 1 }], ['sF', 'Y자 찌르기', 'thrustD', 18, 4, 27, 27, 'm', 2.1, -9, 'ws', { mv: 1.9, fx: 'pierce', wp: 1 }], ['sB', '2차 면역 반응', 'spinS', 17, 7, 26, 25, 'm', 1.95, -7, 'spin', { home: 1, w: 1.4, armor: 1, fx: 'arc', wp: 1 }], ['sD', '표지판 심기', 'plant', 20, 5, 30, 19, 'l', 1.9, -17, 'trip', { w: 1.0, fx: 'web', wp: 1 }], ['sU', '항체 들어올리기', 'slashU', 16, 5, 31, 19, 'm', 1.75, -14, 'L', { fx: 'rise', wp: 1 }]],
      ra: '완벽한 기억', hs: '항체 대폭풍', hsA: 'plant', raS: ['thrust', 'slashH2', 'thrust', 'slashU', 'spinS', 'cast', 'plant'] }),
    plt: F({ name: '혈소판', en: 'PLATELET', side: 'immune', st: 'brawl', hold: 'shield', tool: '방패', col: '#ff9e1e', c2: '#fff3cf', spd: 1.15, pw: 1.02, wt: 0.82, blurb: '작지만 용감한 꼬마 수리공. 낮게 파고들어 박치기와 두 주먹으로 정신없이 두드려요.', tag: ['꼬마', '돌진'],
      G: { b2: { a: 'dropK' }, f2: { a: 'overR' } },
      X: [['1,1', '또닥또닥', 'jabR', 'j'], ['1,1,1', '또닥또닥또닥', 'jabL', 'j'], ['1,1,1,2', '또닥 빙글 펀치', 'hay', 'h'], ['1,2,3', '콩 차기', 'frontL', 'm'], ['2,1', '붕붕 주먹', 'hayL', 'H'], ['2,1,2', '붕붕붕 주먹', 'hay', 'M'], ['df1,1', '연속 박치기', 'headb', 'M'], ['3,4', '깡충 두 발 차기', 'dropK', 'w'], ['d3,1', '정강이 차고 올려치기', 'upperL', 'L']],
      S: [['sN', '반창고 난타', 'rush', 11, 18, 24, 26, 'm', 1.3, -10, 'kd', { hits: [0, 4, 8, 12, 18], mv: 1.1, fx: 'spark' }], ['sF', '방패 미끄럼', 'shB', 16, 8, 25, 27, 'm', 1.35, -6, 'ws', { mv: 2.3, armor: 1, fx: 'beam', wp: 1 }], ['sB', '빙글 방패', 'shS', 15, 6, 25, 23, 'h', 1.4, -4, 'spin', { home: 1, w: 1.3, fx: 'arc', wp: 1 }], ['sD', '지혈 쾅', 'shD', 20, 5, 28, 19, 'l', 1.7, -14, 'trip', { w: 1.1, fx: 'quake', wp: 1 }], ['sU', '방패 로켓', 'shU', 14, 6, 32, 19, 'm', 1.25, -15, 'L', { hop: 1, crush: 'h', fx: 'rise', wp: 1 }]],
      ra: '상처 완전 봉합', hs: '혈전 대공사', hsA: 'shD', raS: ['jabL', 'jabR', 'hayL', 'hay', 'shS', 'shU', 'shD'] }),
    mac: F({ name: '대식세포', en: 'MACROPHAGE', side: 'immune', st: 'noble', hold: 'pole', tool: '큰 낫', col: '#e0a83c', c2: '#fff3d2', spd: 0.93, pw: 0.88, wt: 1.12, blurb: '예의 바른 기사. 느긋하지만 한 방이 묵직하고, 다 먹어 치우는 잡기가 무서워요.', tag: ['한 방', '기사'],
      G: { b2: { a: 'elbowD', armor: 1 }, f3: { a: 'frontK' } },
      X: [['1,2,2', '예의 바른 세 번째', 'chopR', 'M'], ['2,1', '찌르고 베는 손', 'chopL', 'H'], ['2,1,4', '뒤돌아 발꿈치', 'heelK', 'h'], ['f1,2', '손날 십자', 'chopR', 'T'], ['df1,2', '밀고 올려 베기', 'palmU', 'L'], ['3,1', '차고 찌르기', 'spearR', 'w'], ['4,3', '걸어 차기', 'crescL', 'h'], ['d3,2', '발등 밟고 팔꿈치', 'elbow', 'M']],
      S: [['sN', '식포 베기', 'triS', 16, 24, 27, 32, 'm', 2.0, -12, 'kd', { hits: [0, 12, 24], mv: 0.6, fx: 'slash', wp: 1 }], ['sF', '기사의 돌격', 'slashD', 21, 4, 29, 32, 'm', 2.0, -9, 'ws', { mv: 1.7, armor: 1, fx: 'slash', wp: 1 }], ['sB', '식세포 작용', 'grab', 14, 4, 28, 43, 't', 1.15, 0, 0, { mv: 0.5, cg: 1 }], ['sD', '밑동 수확', 'lowS', 21, 4, 31, 22, 'l', 2.0, -21, 'trip', { crouch: 1, crush: 'h', w: 0.7, fx: 'slash', wp: 1 }], ['sU', '낫 걸어 올리기', 'slashU', 17, 5, 31, 21, 'm', 1.8, -14, 'L', { fx: 'slash', wp: 1 }]],
      ra: '남김없이 식사', hs: '리소좀 대절단', hsA: 'slashD', raS: ['slashH', 'slashH2', 'lowS', 'slashU', 'spinS', 'slashU', 'slashD'] }),
    stem: F({ name: '조혈모세포', en: 'STEM CELL', side: 'immune', st: 'palm', hold: 'pole', tool: '생명 지팡이', col: '#4fbf7a', c2: '#e8ffe6', spd: 0.94, pw: 1.18, wt: 0.92, blurb: '모든 혈액세포를 길러 낸 할머니. 부드럽게 돌리는 손이 상대의 힘을 되돌려요.', tag: ['회복', '흘리기'], drain: 1,
      G: { d3: { dmg: 13 }, df1: { st: 12, dmg: 12 }, b1: { a: 'palmL', ht: 'spin', st: 16, dmg: 16 }, f2: { a: 'dpalm', st: 17, ht: 'ws', lv: 'm' } },
      X: [['1,2,1', '구름 손', 'palmL', 'f'], ['1,2,1,2', '구름 손 밀기', 'dpalm', 'w'], ['2,2', '두 겹 밀기', 'palmR', 'M'], ['1,3', '손 얹고 발 걸기', 'lowL', 't'], ['f1,2', '가르고 올리기', 'palmU', 'L'], ['df1,2', '감아 돌리기', 'palmR', 'H'], ['df1,2,1', '감아 돌려 누르기', 'chopL', 'T'], ['b3,2', '무릎 짚고 밀기', 'dpalm', 'w']],
      S: [['sN', '분화의 빛', 'raise', 17, 6, 26, 26, 'm', 2.2, -6, 'ws', { w: 1.3, mv: 0, fx: 'burst', wp: 1 }], ['sF', '지팡이 짚고 밀기', 'thrustD', 17, 5, 26, 25, 'm', 2.0, -7, 'ws', { mv: 1.8, fx: 'beam', wp: 1 }], ['sB', '골수의 원', 'spinS', 18, 7, 26, 22, 'm', 1.9, -6, 'spin', { home: 1, w: 1.5, fx: 'arc', wp: 1 }], ['sD', '뿌리내리기', 'plant', 20, 5, 29, 19, 'l', 2.0, -15, 'trip', { w: 1.2, fx: 'root', wp: 1 }], ['sU', '새싹 틔우기', 'palmU', 15, 5, 30, 18, 'm', 1.2, -13, 'L', { fx: 'root' }]],
      ra: '할머니의 잔소리', hs: '생명의 나무', hsA: 'plant', raS: ['palmL', 'palmR', 'slashH2', 'spinS', 'palmU', 'raise', 'plant'] }),
    mast: F({ name: '비만세포', en: 'MAST CELL', side: 'immune', st: 'brawl', hold: 'gun', tool: '신호포', col: '#ffd21e', c2: '#fff6c8', spd: 1.02, pw: 1.07, wt: 1.0, blurb: '말썽꾸러기 기술자. 막싸움으로 휘젓다가 히스타민 신호포를 쏴요.', tag: ['폭발', '변칙'],
      G: { f3: { a: 'dropK', st: 20, dmg: 23 }, b2: { a: 'elbowD' } },
      X: [['1,2,2', '휘두르고 휘두르기', 'hayL', 'H'], ['1,2,2,2', '바람개비 주먹', 'backfist', 's'], ['1,4', '잽 정강이', 'lowK', 'l'], ['2,3', '휘둘러 앞차기', 'frontL', 'M'], ['f1,1', '훅 두 번', 'hookR', 'H'], ['f1,1,3', '훅 훅 드롭킥', 'dropK', 'w'], ['df1,2', '박치기 퍼올리기', 'upperR', 'L'], ['3,2', '차고 팔꿈치 찍기', 'elbowD', 'T'], ['d3,2', '정강이 차고 휘두르기', 'hay', 'h']],
      S: [['sN', '히스타민 신호탄', 'gunS', 19, 5, 29, 25, 'm', 3.6, -13, 'kd', { w: 0.3, mv: 0, fx: 'boom', wp: 1 }], ['sF', '재채기 돌진', 'headb', 17, 6, 26, 28, 'm', 1.4, -7, 'ws', { mv: 2.0, armor: 1, fx: 'fire' }], ['sB', '반동 피하기', 'gunS', 21, 4, 25, 23, 'm', 2.2, -4, 'ws', { warp: 1, w: 0.6, home: 1, fx: 'boom', wp: 1 }], ['sD', '발밑 폭죽', 'gunD', 18, 5, 29, 20, 'l', 1.9, -15, 'trip', { w: 0.7, crush: 'h', fx: 'boom', wp: 1 }], ['sU', '신호포 어퍼', 'gunU', 16, 5, 30, 20, 'm', 1.35, -14, 'L', { fx: 'boom', wp: 1 }]],
      ra: '알레르기 대소동', hs: '과립 불꽃놀이', hsA: 'gunS', raS: ['hay', 'hayL', 'headb', 'dropK', 'gunS', 'gunU', 'gunS'] }),
    help: F({ name: '헬퍼 T세포', en: 'HELPER T CELL', side: 'immune', st: 'cqc', hold: 'blade', tool: '지휘봉', col: '#3f86ea', c2: '#e0eeff', spd: 1.03, pw: 0.98, wt: 1, blurb: '빈틈없는 지휘관. 짧고 정확한 군대식 격투로 상대의 자세를 무너뜨려요.', tag: ['정확', '제압'],
      G: { b1: { ht: 7 }, f3: { a: 'frontK' } },
      X: [['1,2,1', '제압 삼격', 'elbowL', 'f'], ['1,2,1,2', '제압 완료', 'elbowD', 'T'], ['1,3', '찌르고 무릎', 'kneeL', 'm'], ['1,3,2', '찌르고 무릎 팔꿈치', 'elbowU', 'M'], ['2,1', '밀고 손날', 'chopL', 'H'], ['2,1,3', '밀고 손날 하단', 'lowL', 'l'], ['f1,2', '손날 양쪽', 'chopR', 'h'], ['df1,2', '팔꿈치 올려치기', 'elbowU', 'f'], ['df1,2,3', '팔꿈치 무릎', 'kneeL', 'M'], ['4,2', '차고 넘기기', 'palmR', 'w']],
      S: [['sN', '사이토카인 신호', 'raise', 17, 6, 26, 25, 'm', 1.9, -7, 'kd', { w: 1.1, mv: 0.2, fx: 'burst', wp: 1 }], ['sF', '돌격 명령', 'thrustD', 16, 4, 26, 27, 'm', 1.75, -7, 'ws', { mv: 1.9, fx: 'beam', wp: 1 }], ['sB', '뒤로 돌아', 'spinS', 16, 6, 25, 23, 'h', 1.55, -4, 'spin', { home: 1, w: 1.3, fx: 'arc', wp: 1 }], ['sD', '하단 소탕', 'lowS', 18, 4, 29, 18, 'l', 1.6, -17, 'trip', { crouch: 1, crush: 'h', w: 0.6, fx: 'slash', wp: 1 }], ['sU', '경례 어퍼', 'elbowU', 14, 5, 30, 19, 'm', 1.15, -14, 'L', { mv: 0.4, fx: 'rise' }]],
      ra: '전군 돌격', hs: '면역 총동원령', hsA: 'slashD', raS: ['elbow', 'chopL', 'chopR', 'knee', 'slashH2', 'spinS', 'thrustD'] }),
    card: F({ name: '심근세포', en: 'CARDIOMYOCYTE', side: 'immune', st: 'box', hold: 'twin', tool: '전기봉', col: '#ff4057', c2: '#ffe3e6', spd: 1.1, pw: 0.9, wt: 1.05, blurb: '평생 쉬지 않는 심장의 열혈 권투 선수. 박자를 타는 연타가 끝나지 않아요.', tag: ['연타', '열혈'],
      X: [['1,1', '두근두근', 'jabL', 'j'], ['1,1,2', '두근두근 스트레이트', 'jabR', 'j'], ['1,1,2,1', '두근 훅', 'hookL', 'h'], ['1,2,1', '원투 보디', 'bodyL', 'f'], ['1,2,1,2', '원투 보디 어퍼', 'upperR', 'L'], ['2,1', '투원', 'hookL', 'H'], ['2,1,2', '투원투', 'overR', 'M'], ['f1,2', '훅 어퍼', 'upperR', 'M'], ['df1,1', '보디 두 방', 'bodyL', 'f'], ['df1,1,2', '보디 두 방 훅', 'hookR', 's'], ['b1,2', '돌려 치고 스트레이트', 'overR', 'w']],
      S: [['sN', '심박 난타', 'rush', 13, 20, 25, 28, 'm', 1.3, -10, 'kd', { hits: [0, 4, 8, 12, 16, 20], mv: 1.0, fx: 'volt', wp: 1 }], ['sF', '박출 스트레이트', 'overR', 16, 4, 26, 29, 'm', 1.55, -8, 'ws', { mv: 1.7, fx: 'volt', wp: 1 }], ['sB', '부정맥 반격', 'backfist', 14, 5, 25, 24, 'h', 1.35, -3, 'spin', { home: 1, w: 1.2, fx: 'volt', wp: 1 }], ['sD', '심실 수축', 'groundP', 20, 5, 29, 21, 'l', 1.7, -14, 'trip', { w: 1.1, fx: 'volt', wp: 1 }], ['sU', '승모판 어퍼', 'riseU', 14, 6, 33, 21, 'm', 1.2, -16, 'L', { hop: 1, crush: 'h', fx: 'volt', wp: 1 }]],
      ra: '멈추지 않는 심장', hs: '제세동 일격', hsA: 'overR', raS: ['jabL', 'jabR', 'bodyL', 'hookR', 'hookL', 'upperR', 'riseU'] }),
    neu: F({ name: '뉴런', en: 'NEURON', side: 'immune', st: 'kick', hold: 'pole', tool: '전기창', col: '#2fb4ff', c2: '#e4f7ff', spd: 1.12, pw: 0.98, wt: 0.96, blurb: '생각보다 발이 먼저 나가는 번개 기술자. 긴 다리로 멀리서 찌르듯 차요.', tag: ['번개', '긴 거리'],
      G: { '3': { a: 'stepL', lv: 'm' }, f1: { a: 'spearL' }, f2: { a: 'spearR' }, df4: { r: 1.45 } },
      X: [['1,2,4', '찌릿 하이킥', 'stepK', 'h'], ['3,3', '번개 차기 둘', 'stepL', 'H'], ['3,3,3', '번개 차기 셋', 'roundL', 'H'], ['3,3,3,4', '번개 차기 끝', 'heelK', 'h'], ['4,4', '번개 이단', 'stepK', 'M'], ['f1,2', '전선 찌르기', 'spearR', 'j'], ['f1,2,4', '전선 찌르고 차기', 'sideK', 'w'], ['d3,4', '낮고 높게', 'roundK', 'h'], ['df1,3', '팔꿈치 찍어차기', 'axeL', 'T'], ['df4,4', '밀고 차올리기', 'legLift', 'L']],
      S: [['sN', '활동전위 삼연', 'triT', 14, 20, 26, 26, 'm', 2.3, -12, 'kd', { hits: [0, 10, 20], mv: 0.5, fx: 'volt', wp: 1 }], ['sF', '도약 전도', 'thrustD', 16, 5, 28, 28, 'm', 2.2, -9, 'ws', { mv: 2.1, fx: 'volt', wp: 1 }], ['sB', '시냅스 순간이동', 'roundK', 22, 4, 25, 23, 'h', 1.4, -4, 'spin', { warp: 1, w: 0.8, home: 1, fx: 'volt' }], ['sD', '접지', 'plant', 19, 5, 30, 19, 'l', 2.0, -17, 'trip', { w: 1.1, fx: 'volt', wp: 1 }], ['sU', '번개 올려차기', 'flipK', 15, 6, 32, 20, 'm', 1.3, -16, 'L', { hop: 1, fx: 'volt' }]],
      ra: '전신 과부하', hs: '천둥 신호', hsA: 'plant', raS: ['stepL', 'stepK', 'thrust', 'slashH2', 'spinS', 'flipK', 'plant'] }),
    ost: F({ name: '조골세포', en: 'OSTEOBLAST', side: 'immune', st: 'heavy', hold: 'heavy', tool: '뼈 망치', col: '#d99a5a', c2: '#fff0dc', spd: 0.9, pw: 1.09, wt: 1.18, blurb: '묵묵히 뼈를 쌓는 석공. 바위 같은 주먹으로 버티며 한 방씩 쌓아 올려요.', tag: ['맷집', '강타'],
      G: { f1: { a: 'elbowL' }, df1: { a: 'elbow' } },
      X: [['1,2,1', '벽돌 세 장', 'bodyL', 'f'], ['1,2,1,2', '벽돌 네 장', 'hammer', 'T'], ['2,2', '두 번 다지기', 'overR', 'M'], ['1,1', '못 박기', 'elbowL', 'f'], ['1,1,2', '못 박고 올리기', 'upperR', 'L'], ['f1,2', '팔꿈치 큰 주먹', 'hay', 'h'], ['df1,2', '밀어 다지기', 'dpalm', 'w'], ['3,2', '밟고 내려찍기', 'elbowD', 'T'], ['b1,2', '뒤돌아 내려치기', 'hammer', 'M']],
      S: [['sN', '골조 다지기', 'slashD', 18, 4, 27, 29, 'm', 1.75, -9, 'tb', { mv: 0.5, armor: 1, fx: 'quake', wp: 1 }], ['sF', '석공의 돌격', 'tackle', 18, 8, 26, 29, 'm', 1.3, -7, 'ws', { mv: 1.9, armor: 1, fx: 'beam' }], ['sB', '큰 망치 돌리기', 'spinS', 20, 7, 28, 28, 'm', 1.75, -9, 'kd', { home: 1, w: 1.4, armor: 1, fx: 'arc', wp: 1 }], ['sD', '주춧돌 쾅', 'plant', 22, 5, 30, 24, 'l', 1.85, -15, 'trip', { w: 1.1, fx: 'quake', wp: 1 }], ['sU', '기둥 세우기', 'slashU', 17, 5, 30, 21, 'm', 1.6, -14, 'L', { fx: 'bone', wp: 1 }]],
      ra: '뼈대 완공', hs: '골밀도 폭발', hsA: 'slashD', raS: ['hookR', 'elbowL', 'hammer', 'slashH2', 'slashU', 'spinS', 'slashD'] }),
    /* ── 병원체 12명 ── */
    cor: F({ name: '코로나바이러스', en: 'CORONAVIRUS', side: 'pathogen', st: 'noble', hold: 'pole', tool: '왕관 창', col: '#f0394a', c2: '#ffd98a', spd: 0.97, pw: 1.06, wt: 1.05, blurb: '왕관을 쓴 군주. 뒷짐을 지고 서서 손날과 긴 발로 내려다보듯 싸워요.', tag: ['위압', '긴 거리'],
      G: { '3': { a: 'stepL' }, b2: { a: 'heelK', armor: 1 } },
      X: [['1,2,1', '왕명 세 번', 'chopL', 'H'], ['1,2,1,2', '왕명 거역 금지', 'palmR', 'w'], ['2,4', '찌르고 걷어차기', 'stepK', 'h'], ['3,4', '계단 밟기', 'axeK', 'T'], ['f1,1', '뺨 때리기', 'slapR', 'H'], ['f1,1,2', '뺨 때리고 내치기', 'backfist', 's'], ['df1,4', '밀고 짓밟기', 'stomp', 't', { r: 1.2 }], ['df1,2', '밀고 들어올리기', 'palmU', 'L'], ['4,3', '긴 다리 왕복', 'heelL', 'h']],
      S: [['sN', '스파이크 세례', 'triT', 16, 20, 26, 28, 'm', 2.25, -12, 'kd', { hits: [0, 10, 20], mv: 0.5, fx: 'spike', wp: 1 }], ['sF', '왕의 행차', 'thrustD', 18, 5, 28, 30, 'm', 2.2, -9, 'ws', { mv: 1.9, fx: 'spike', wp: 1 }], ['sB', '변이 출현', 'spinS', 22, 6, 26, 24, 'm', 1.95, -6, 'spin', { warp: 1, home: 1, w: 1.2, fx: 'smoke', wp: 1 }], ['sD', '무릎 꿇어라', 'plant', 21, 5, 30, 21, 'l', 2.0, -17, 'trip', { w: 1.1, fx: 'spike', wp: 1 }], ['sU', '왕관 올려 찌르기', 'slashU', 17, 5, 31, 20, 'm', 1.85, -14, 'L', { fx: 'spike', wp: 1 }]],
      ra: '팬데믹 대관식', hs: '왕관 폭발', hsA: 'plant', raS: ['chopL', 'chopR', 'thrust', 'slashH2', 'slashU', 'spinS', 'thrustD'] }),
    flu: F({ name: '독감 바이러스', en: 'INFLUENZA', side: 'pathogen', st: 'cqc', hold: 'whip', tool: '사슬칼', col: '#8a7ad6', c2: '#e6e0ff', spd: 1.18, pw: 1.25, wt: 0.92, blurb: '해마다 모습을 바꾸는 닌자. 바닥에 붙어 움직이며 하단과 순간이동으로 흔들어요.', tag: ['하단', '순간이동'],
      G: { d3: { dmg: 13, st: 15 }, db3: { dmg: 11 }, f1: { st: 12 }, '4': { a: 'heelK' }, d4: { a: 'helic' }, u4: { a: 'fflip' }, b2: { a: 'handK', armor: 0, st: 19 } },
      X: [['1,2,3', '연막 하단', 'lowL', 'l'], ['1,2,3,4', '연막 뒤차기', 'handK', 'T'], ['1,1', '빠른 손끝', 'spearR', 'j'], ['1,1,4', '손끝 돌려차기', 'spinK', 'h'], ['3,4', '무릎 발꿈치', 'heelK', 'h'], ['d3,3', '낮게 두 번', 'lowL', 'l'], ['d3,3,4', '낮게 두 번 물구나무', 'handK', 'L'], ['4,3', '회오리 차기', 'spinL', 'M'], ['f1,3', '손날 하단 쓸기', 'sweep', 't'], ['df1,4', '팔꿈치 공중제비', 'fflip', 'T', { hop: 1 }]],
      S: [['sN', '사슬 연무', 'whipX', 15, 20, 26, 26, 'm', 2.3, -12, 'kd', { hits: [0, 10, 20], mv: 0.3, fx: 'whip', wp: 1 }], ['sF', '사슬 끌어오기', 'whipH', 17, 5, 24, 23, 'm', 2.7, -10, 'pull', { mv: 0, fx: 'whip', wp: 1 }], ['sB', '항원 변이', 'spinK', 19, 4, 24, 24, 'm', 1.4, -4, 'spin', { warp: 1, w: 0.8, home: 1, fx: 'smoke' }], ['sD', '회오리 바닥 쓸기', 'helic', 17, 8, 27, 21, 'l', 1.55, -17, 'trip', { mv: 1.0, crouch: 1, crush: 'h', w: 0.9, fx: 'wind' }], ['sU', '공중제비 차기', 'flipK', 14, 6, 32, 19, 'm', 1.25, -16, 'L', { hop: 1, fx: 'wind' }]],
      ra: '계절 대유행', hs: '뉴라미니다아제 절단', hsA: 'whipD', raS: ['heelK', 'lowL', 'whipH', 'spinK', 'whipU', 'handK', 'whipD'] }),
    rab: F({ name: '광견병 바이러스', en: 'RABIES VIRUS', side: 'pathogen', st: 'beast', hold: 'claw', tool: '발톱', col: '#7fd02e', c2: '#f0ffc8', spd: 1.2, pw: 0.93, wt: 0.88, blurb: '늑대 후드를 쓴 꼬마. 네 발로 뛰어다니며 할퀴고 물어뜯어요.', tag: ['야수', '러시'],
      G: { f1: { lv: 'm' }, b1: { lv: 'm' } },
      X: [['1,2,1', '할퀴기 세 번', 'swipeL', 'f'], ['1,2,1,2', '할퀴기 네 번', 'clawD', 'M'], ['1,2,3', '할퀴고 물기', 'bite', 'M'], ['2,1', '교차 할퀴기', 'clawL', 'H'], ['2,1,2', '교차 올려 할퀴기', 'clawU', 'L'], ['2,3', '긁고 덮치기', 'pounce', 'w'], ['f1,2', '낮은 발톱 왕복', 'swipeR', 'f'], ['f1,2,3', '낮은 발톱 덮치기', 'pounce', 'T'], ['d3,1', '발목 물기', 'bite', 'l'], ['df1,2', '물고 흔들기', 'clawR', 'h']],
      S: [['sN', '광기 난무', 'clawRush', 11, 22, 24, 28, 'm', 1.45, -11, 'kd', { hits: [0, 5, 10, 14, 18, 22], mv: 1.1, fx: 'claw', wp: 1 }], ['sF', '사냥꾼 덮치기', 'pounce', 16, 6, 25, 26, 'm', 1.5, -5, 'ws', { mv: 2.4, hop: 1, fx: 'claw', wp: 1 }], ['sB', '목덜미 물기', 'grab', 13, 4, 27, 42, 't', 1.1, 0, 0, { mv: 0.6, cg: 1 }], ['sD', '다리 할퀴기', 'swipeR', 16, 4, 27, 16, 'l', 1.45, -13, 4, { crouch: 1, crush: 'h', w: 0.7, fx: 'claw', wp: 1 }], ['sU', '달 보고 뛰기', 'fflip', 15, 6, 31, 19, 'm', 1.3, -15, 'L', { hop: 1, fx: 'claw' }]],
      ra: '보름달의 광기', hs: '공수병 포효', hsA: 'clawX', raS: ['clawL', 'clawR', 'swipeL', 'swipeR', 'bite', 'clawU', 'pounce'] }),
    tet: F({ name: '파상풍균', en: 'TETANUS', side: 'pathogen', st: 'heavy', hold: 'heavy', tool: '녹슨 망치', col: '#c8703a', c2: '#ffe0c0', spd: 0.82, pw: 1.0, wt: 1.38, blurb: '녹슨 갑옷의 거인. 아주 느리지만 스치기만 해도 온몸이 굳어요.', tag: ['거인', '한 방'],
      G: { '3': { a: 'frontK' }, d3: { r: 1.35 }, f3: { armor: 1, st: 20 } },
      X: [['1,2,2', '큰 주먹 셋', 'hammer', 'T'], ['1,1', '왼손 두 번', 'elbowL', 'f'], ['1,1,2', '굳은 주먹', 'lariat', 'w'], ['2,1', '큰 훅 왕복', 'hookL', 'h'], ['f1,2', '훅 박치기', 'headb', 'M'], ['df1,2', '배 치고 올리기', 'upperR', 'L'], ['3,2', '걷어차고 깔아뭉개기', 'elbowD', 'T'], ['b1,2', '돌며 라리아트', 'lariat', 'w'], ['d3,2', '짓밟고 후리기', 'hay', 'M']],
      S: [['sN', '녹슨 내려찍기', 'slashD', 20, 4, 28, 34, 'm', 1.8, -10, 'tb', { armor: 1, mv: 0.5, fx: 'quake', wp: 1 }], ['sF', '강철 돌진', 'tackle', 20, 9, 27, 33, 'm', 1.4, -7, 'ws', { mv: 2.1, armor: 1, fx: 'beam' }], ['sB', '근육 경직', 'grab', 15, 4, 28, 50, 't', 1.2, 0, 0, { mv: 0.5, cg: 1 }], ['sD', '녹물 지진', 'plant', 23, 5, 30, 27, 'l', 2.0, -15, 'trip', { w: 1.2, fx: 'quake', wp: 1 }], ['sU', '망치 올려치기', 'slashU', 19, 5, 30, 24, 'm', 1.7, -14, 'L', { fx: 'big', wp: 1 }]],
      ra: '온몸 강직', hs: '붉은 녹 대폭발', hsA: 'slashD', raS: ['hookR', 'hookL', 'headb', 'hammer', 'spinS', 'slashU', 'slashD'] }),
    tb: F({ name: '결핵균', en: 'TUBERCULOSIS', side: 'pathogen', st: 'drunk', hold: 'blade', tool: '지팡이 칼', col: '#d8b04a', c2: '#fff2cc', spd: 1.0, pw: 0.88, wt: 0.98, blurb: '비틀거리는 늙은 방랑자. 넘어질 듯 말 듯 피하면서 엉뚱한 곳에서 주먹이 나와요.', tag: ['취권', '변칙'],
      G: { f1: { crush: 'h' }, df1: { crush: 'h' } },
      X: [['1,2,1', '비틀 세 잔', 'dkCupL', 'H'], ['1,2,1,2', '비틀 네 잔', 'dkElb', 'M'], ['1,2,4', '넘어지며 차기', 'dkKick', 'm'], ['2,2', '술잔 비우기', 'dkCup', 'H'], ['2,2,2', '술잔 던지기', 'hay', 'w'], ['f1,3', '기대며 걸기', 'sweep', 't'], ['df1,2', '넘어지며 박치기', 'headb', 'T'], ['4,3', '누워서 두 번 차기', 'dkKick', 'M'], ['b2,2', '팔꿈치 연속 넘어지기', 'elbowU', 'L'], ['3,1', '차고 휘청', 'flailL', 'h']],
      S: [['sN', '기침 세 번', 'triS', 15, 22, 26, 28, 'm', 1.7, -12, 'kd', { hits: [0, 10, 22], mv: 0.7, fx: 'slash', wp: 1 }], ['sF', '지팡이 속 칼날', 'thrustD', 15, 4, 28, 28, 'm', 1.95, -9, 'ws', { mv: 1.7, fx: 'slash', wp: 1 }], ['sB', '비틀 뒤돌아 베기', 'spinS', 17, 6, 26, 24, 'h', 1.7, -4, 'spin', { home: 1, w: 1.3, crush: 'h', fx: 'smoke', wp: 1 }], ['sD', '잠복감염', 'lowS', 18, 4, 28, 17, 'l', 1.7, -14, 4, { crouch: 1, crush: 'h', w: 0.6, dot: 8, fx: 'smoke', wp: 1 }], ['sU', '드러누워 차기', 'dkKick', 16, 5, 29, 19, 'm', 1.35, -14, 'L', { fx: 'wind' }]],
      ra: '오랜 잠복의 끝', hs: '건락 괴사', hsA: 'slashH', raS: ['dkCupL', 'dkCup', 'dkElb', 'slashH2', 'spinS', 'slashU', 'thrustD'] }),
    sal: F({ name: '살모넬라균', en: 'SALMONELLA', side: 'pathogen', st: 'kick', hold: 'whip', tool: '편모 채찍', col: '#6ecb35', c2: '#f3ffd0', spd: 1.13, pw: 1.24, wt: 0.96, blurb: '통통 튀는 말괄량이. 다리를 높이 뻗는 발차기로 놀리듯 싸우고 채찍으로 낚아채요.', tag: ['발차기', '채찍'],
      G: { d3: { dmg: 12 }, '4': { a: 'stepK' }, b1: { a: 'heelK' }, u4: { a: 'fflip' } },
      X: [['1,2,4', '깡충 하이킥', 'heelK', 'h'], ['3,3', '무릎 차올리기', 'legLiftL', 'f'], ['3,3,4', '무릎 차고 돌기', 'spinK', 'M', { home: 1 }], ['4,4', '발끝 두 번', 'stepK', 'H'], ['4,4,4', '발끝 세 번', 'axeK', 'T'], ['4,3', '약 올리는 하단', 'lowL', 'l'], ['f1,4', '밀고 차올리기', 'legLift', 'L'], ['df1,3', '팔꿈치 초승달', 'crescL', 'h'], ['d3,4', '발목 차고 물구나무', 'handK', 'T'], ['df4,3', '앞차기 회전', 'heelL', 's']],
      S: [['sN', '편모 삼연 채찍', 'whipX', 15, 20, 26, 26, 'm', 2.35, -12, 'kd', { hits: [0, 10, 20], mv: 0.3, fx: 'whip', wp: 1 }], ['sF', '낚아채기', 'whipH', 17, 5, 24, 23, 'm', 2.7, -10, 'pull', { mv: 0, fx: 'whip', wp: 1 }], ['sB', '회오리 채찍', 'spinS', 18, 7, 26, 23, 'h', 2.1, -6, 'spin', { home: 1, w: 1.5, fx: 'whip', wp: 1 }], ['sD', '배탈 하단', 'whipL', 19, 5, 29, 16, 'l', 2.1, -16, 'trip', { crush: 'h', w: 0.5, dot: 8, fx: 'whip', wp: 1 }], ['sU', '깡충 공중제비', 'flipK', 15, 6, 32, 20, 'm', 1.3, -16, 'L', { hop: 1, fx: 'rise' }]],
      ra: '식중독 대소동', hs: '독소 채찍질', hsA: 'whipD', raS: ['stepL', 'stepK', 'heelK', 'whipH', 'whipU', 'flipK', 'whipD'] }),
    mal: F({ name: '말라리아 원충', en: 'PLASMODIUM', side: 'pathogen', st: 'noble', hold: 'blade', tool: '세검', col: '#e0344e', c2: '#ffe2d8', spd: 1.1, pw: 0.89, wt: 0.95, blurb: '우아한 흡혈 귀족. 한 손으로 겨누고 날카롭게 찔러요. 각성하면 체력을 빼앗아요.', tag: ['흡혈', '찌르기'], drain: 1,
      G: { b1: { a: 'chopR' }, df1: { a: 'spearL' } },
      X: [['1,1', '가볍게 두 번', 'spearL', 'j'], ['1,1,1', '가볍게 세 번', 'spearR', 'j'], ['1,1,1,4', '우아한 마무리', 'stepK', 'w'], ['1,2,3', '찌르고 발등', 'lowL', 'l'], ['2,2', '깊이 두 번', 'spearR', 'M'], ['f1,2', '손날 인사', 'backfist', 's'], ['df1,2', '찔러 올리기', 'palmU', 'L'], ['3,4', '앞차기 발꿈치', 'heelK', 'h'], ['4,2', '걷어차고 찌르기', 'spearR', 'w'], ['b3,2', '무릎 꿇리기', 'chopR', 'T']],
      S: [['sN', '모기 주둥이 연속', 'triT', 15, 20, 26, 25, 'm', 1.95, -11, 'kd', { hits: [0, 5, 10, 15, 20], mv: 0.8, fx: 'pierce', wp: 1, seq: ['thrust', 'thrust', 'thrust', 'thrust', 'thrustD'] }], ['sF', '적혈구 침투', 'thrustD', 17, 4, 28, 26, 'm', 1.95, -8, 'ws', { mv: 1.9, fx: 'pierce', wp: 1 }], ['sB', '망토 회피', 'slashH2', 20, 4, 24, 23, 'm', 1.7, -4, 'spin', { warp: 1, home: 1, w: 0.9, fx: 'smoke', wp: 1 }], ['sD', '발등 찌르기', 'lowS', 16, 4, 27, 16, 'l', 1.75, -13, 4, { crouch: 1, crush: 'h', w: 0.45, fx: 'pierce', wp: 1 }], ['sU', '붉은 초승달', 'slashU', 15, 5, 31, 18, 'm', 1.6, -14, 'L', { hop: 1, fx: 'slash', wp: 1 }]],
      ra: '사흘열의 무도회', hs: '붉은 만찬', hsA: 'thrustD', raS: ['thrust', 'thrust', 'slashH2', 'thrust', 'slashU', 'spinS', 'thrustD'] }),
    rin: F({ name: '무좀균', en: 'RINGWORM', side: 'pathogen', st: 'brawl', hold: 'heavy', tool: '포자 철퇴', col: '#c89a4a', c2: '#ffeec4', spd: 0.98, pw: 0.93, wt: 1.1, blurb: '끈질긴 뒷골목 싸움꾼. 큰 주먹, 박치기, 라리아트로 거칠게 몰아붙여요.', tag: ['거친', '한 방'],
      G: { f1: { a: 'elbowL' }, f3: { a: 'dropK', st: 20, dmg: 23 } },
      X: [['1,2,1', '막 주먹 셋', 'hayL', 'H'], ['1,2,1,2', '막 주먹 넷', 'hay', 'M'], ['1,1', '잽 박치기', 'headb', 'f'], ['1,1,2', '잽 박치기 라리아트', 'lariat', 'w'], ['2,3', '휘두르고 무릎', 'kneeL', 'M'], ['2,2', '두 번 휘두르기', 'hay', 'h'], ['df1,1', '박치기 두 번', 'headb', 'M'], ['df1,2', '박치기 퍼올리기', 'upperR', 'L'], ['b1,2', '백너클 내려찍기', 'elbowD', 'T'], ['3,4', '걷어차고 쓸기', 'sweep', 't']],
      S: [['sN', '포자 철퇴 난타', 'triS', 16, 22, 27, 31, 'm', 1.65, -11, 'kd', { hits: [0, 11, 22], mv: 0.7, fx: 'spore', wp: 1 }], ['sF', '골목 돌진', 'lariat', 17, 6, 26, 29, 'm', 1.4, -7, 'ws', { mv: 2.0, armor: 1, fx: 'beam' }], ['sB', '간지럼 조르기', 'grab', 14, 4, 27, 43, 't', 1.1, 0, 0, { mv: 0.5, cg: 1 }], ['sD', '포자 뿌리기', 'plant', 21, 5, 29, 20, 'l', 1.8, -15, 'trip', { w: 1.1, dot: 8, fx: 'spore', wp: 1 }], ['sU', '철퇴 퍼올리기', 'slashU', 17, 5, 30, 21, 'm', 1.55, -14, 'L', { fx: 'spore', wp: 1 }]],
      ra: '끝없는 재발', hs: '포자 대폭발', hsA: 'slashD', raS: ['hay', 'hayL', 'headb', 'lariat', 'slashH2', 'slashU', 'slashD'] }),
    pla: F({ name: '페스트균', en: 'YERSINIA PESTIS', side: 'pathogen', st: 'crane', hold: 'pole', tool: '검은 낫', col: '#8f9aa8', c2: '#eef2ff', spd: 1.06, pw: 1.14, wt: 0.9, blurb: '새 부리 가면을 쓴 소녀. 한 다리로 서서 새처럼 쪼고 날개를 펼치듯 쳐요.', tag: ['학권', '낫'],
      G: { ff2: { a: 'craneK' }, f1: { lv: 'm' } },
      X: [['1,2,1', '쪼기 세 번', 'beakL', 'j'], ['1,2,1,2', '쪼고 날갯짓', 'wingD', 'M'], ['1,3', '쪼고 초승달', 'crescL', 'h'], ['2,2', '깊이 쪼기 둘', 'beakR', 'H'], ['2,2,4', '쪼고 학 차기', 'craneK', 'L', { hop: 1 }], ['3,4', '양 날개 차기', 'crescR', 'h'], ['f1,2', '부리 돌려 치기', 'backfist', 's'], ['df1,4', '날개 치고 하단', 'sweep', 't'], ['df1,2', '날개 접어 치기', 'wingD', 'T'], ['4,3', '학 다리 뒤차기', 'heelL', 'M']],
      S: [['sN', '검은 수확', 'triS', 15, 22, 26, 28, 'm', 1.9, -12, 'kd', { hits: [0, 11, 22], mv: 0.6, fx: 'slash', wp: 1 }], ['sF', '까마귀 급습', 'slashD', 18, 4, 27, 28, 'm', 1.95, -8, 'ws', { mv: 1.9, hop: 1, fx: 'smoke', wp: 1 }], ['sB', '쥐 떼 소용돌이', 'spinS', 17, 7, 26, 24, 'h', 1.95, -5, 'spin', { home: 1, w: 1.4, fx: 'smoke', wp: 1 }], ['sD', '벼룩의 길', 'lowS', 19, 4, 29, 18, 'l', 1.95, -17, 'trip', { crouch: 1, crush: 'h', w: 0.7, dot: 7, fx: 'slash', wp: 1 }], ['sU', '날아오르는 학', 'craneK', 15, 6, 31, 20, 'm', 1.25, -15, 'L', { hop: 1, crush: 'h', fx: 'wind' }]],
      ra: '검은 밤의 행진', hs: '흑사 대수확', hsA: 'slashD', raS: ['beakL', 'beakR', 'crescR', 'slashH2', 'lowS', 'spinS', 'slashD'] }),
    pri: F({ name: '프리온', en: 'PRION', side: 'pathogen', st: 'snake', hold: 'pole', tool: '뒤틀린 지팡이', col: '#a05ad0', c2: '#f0dcff', spd: 0.96, pw: 1.21, wt: 0.94, blurb: '뒤틀린 할머니. 팔이 뱀처럼 휘어 들어와 어디서 때릴지 알 수 없어요.', tag: ['변칙', '독'],
      G: { f2: { crush: 'h' }, '4': { a: 'crescR' } },
      X: [['1,2,1', '세 번 물기', 'snakeL', 'j'], ['1,2,1,2', '네 번 물기', 'palmU', 'L'], ['1,1', '얽히는 손', 'snakeL', 'f'], ['1,1,3', '얽혀 넘기기', 'sweep', 't'], ['2,1', '되감아 물기', 'backfist', 's'], ['f1,2', '휘감아 찌르기', 'snakeR', 'M'], ['df1,2', '낮게 감아 물기', 'snakeR', 'H'], ['df1,2,1', '감아 물고 당기기', 'chopL', 'T'], ['3,2', '차고 휘어 치기', 'dkCup', 'h'], ['b3,1', '무릎 짚고 물기', 'snakeL', 'M']],
      S: [['sN', '접힘 오류', 'cast', 20, 5, 28, 23, 'm', 3.6, -12, 'spin', { w: 0.3, mv: 0, fx: 'warp', wp: 1 }], ['sF', '뒤틀린 찌르기', 'thrustD', 17, 5, 26, 26, 'm', 2.05, -8, 'ws', { mv: 1.6, fx: 'warp', wp: 1 }], ['sB', '구조 뒤집기', 'spinS', 21, 6, 25, 23, 'm', 1.9, -5, 'spin', { warp: 1, home: 1, w: 1.3, fx: 'warp', wp: 1 }], ['sD', '기억 지우기', 'plant', 20, 5, 29, 19, 'l', 2.0, -15, 'trip', { w: 1.1, dot: 9, fx: 'warp', wp: 1 }], ['sU', '뱀 솟구치기', 'palmU', 15, 5, 30, 19, 'm', 1.25, -14, 'L', { fx: 'warp' }]],
      ra: '끝없는 연쇄 변형', hs: '구멍 난 기억', hsA: 'plant', raS: ['snakeL', 'snakeR', 'snakeL', 'slashH2', 'spinS', 'cast', 'plant'] }),
    nor: F({ name: '노로바이러스', en: 'NOROVIRUS', side: 'pathogen', st: 'drunk', hold: 'gun', tool: '물총', col: '#22c8c8', c2: '#e0ffff', spd: 1.14, pw: 1.12, wt: 0.84, blurb: '우비를 입은 장난꾸러기. 팔을 붕붕 휘두르고 엉덩방아를 찧고 물총을 쏴요.', tag: ['장난', '물총'],
      G: { '1': { a: 'flailL' }, '2': { a: 'flailR' }, f2: { a: 'hay' }, df1: { a: 'belly' }, f3: { a: 'hipB', st: 19 }, b2: { a: 'seat', armor: 0, hop: 1 }, df2: { a: 'legLift' } },
      X: [['1,2,1', '붕붕붕', 'flailL', 'j'], ['1,2,1,2', '붕붕붕붕', 'flailR', 'j'], ['1,2,1,2,1', '풍차 돌리기', 'hayL', 'M'], ['2,3', '휘두르고 발 걸기', 'lowL', 'l'], ['2,3,3', '발 걸고 엉덩이', 'hipB', 'w', { r: 1.25 }], ['f1,2', '빙글 휘두르기', 'backfist', 's'], ['df1,2', '배치기 엉덩방아', 'seat', 'T', { hop: 1 }], ['3,4', '첨벙 두 발 차기', 'dropK', 'w'], ['4,4', '미끄덩 차기', 'dkKick', 'M'], ['d3,2', '발목 차고 휘두르기', 'legLift', 'L']],
      S: [['sN', '물총 발사', 'gunS', 18, 6, 28, 22, 'm', 3.8, -13, 'kd', { w: 0.3, mv: 0, fx: 'water', wp: 1 }], ['sF', '빗길 미끄럼', 'slideK', 16, 8, 26, 24, 'm', 1.45, -7, 'ws', { mv: 2.2, crush: 'h', fx: 'water' }], ['sB', '빙글빙글 물뿌리기', 'spinS', 16, 8, 25, 22, 'h', 1.75, -4, 'spin', { home: 1, w: 1.5, fx: 'water', wp: 1 }], ['sD', '웅덩이 만들기', 'gunD', 17, 5, 28, 17, 'l', 1.9, -13, 'trip', { w: 0.8, crush: 'h', dot: 7, fx: 'water', wp: 1 }], ['sU', '물줄기 뿜기', 'gunU', 15, 6, 30, 19, 'm', 1.35, -14, 'L', { fx: 'water', wp: 1 }]],
      ra: '화장실 대란', hs: '물벼락', hsA: 'gunS', raS: ['flailL', 'flailR', 'hayL', 'belly', 'gunS', 'gunU', 'gunS'] }),
    cho: F({ name: '콜레라균', en: 'VIBRIO CHOLERAE', side: 'pathogen', st: 'brawl', hold: 'pole', tool: '갈고리 작살', col: '#2f8fb8', c2: '#dcf6ff', spd: 0.99, pw: 1.2, wt: 1.12, blurb: '파도를 타는 뱃사람. 넓게 버티고 서서 큰 팔로 끌어당기고 메쳐요.', tag: ['뱃사람', '끌어오기'],
      G: { df2: { st: 14 }, f2: { st: 15 }, d3: { dmg: 13 }, f1: { a: 'chopL' }, df1: { a: 'bodyR' }, b2: { a: 'lariat' } },
      X: [['1,2,1', '파도 세 번', 'hookL', 'H'], ['1,2,1,2', '큰 파도', 'hammer', 'T'], ['1,4', '잽 갑판 쓸기', 'sweep', 't'], ['2,1', '노 젓기', 'hayL', 'h'], ['f1,2', '닻 던지기', 'hay', 'M'], ['df1,2', '배 치고 닻 올리기', 'upperR', 'L'], ['df1,1', '배 두 번 치기', 'bodyL', 'f'], ['df1,1,2', '배 두 번 치고 들이받기', 'headb', 'w'], ['3,2', '걷어차고 팔꿈치 닻', 'elbowD', 'T'], ['b1,2', '돌아 라리아트', 'lariat', 'w']],
      S: [['sN', '작살 세 번', 'triT', 16, 20, 26, 28, 'm', 2.25, -12, 'kd', { hits: [0, 10, 20], mv: 0.5, fx: 'water', wp: 1 }], ['sF', '갈고리 끌어오기', 'thrust', 17, 5, 24, 24, 'm', 2.6, -10, 'pull', { mv: 0, fx: 'whip', wp: 1 }], ['sB', '소용돌이', 'spinS', 17, 7, 26, 26, 'm', 2.0, -8, 'kd', { home: 1, w: 1.5, fx: 'water', wp: 1 }], ['sD', '갑판 쓸기', 'lowS', 20, 4, 30, 20, 'l', 2.05, -19, 'trip', { crouch: 1, crush: 'h', w: 0.7, fx: 'water', wp: 1 }], ['sU', '파도타기 올려치기', 'slashU', 17, 5, 31, 21, 'm', 1.8, -14, 'L', { fx: 'water', wp: 1 }]],
      ra: '폭풍우 항해', hs: '해일', hsA: 'slashD', raS: ['hay', 'hayL', 'thrust', 'slashH2', 'slashU', 'spinS', 'slashD'] })
  };
  const ORDER = Object.keys(CH);
  const RIVAL = { neutrophil: 'cor', cor: 'neutrophil', nk: 'flu', flu: 'nk', adi: 'tet', tet: 'adi', rbc: 'mal', mal: 'rbc', memb: 'pri', pri: 'memb', plt: 'nor', nor: 'plt', mac: 'tb', tb: 'mac', stem: 'pri', mast: 'rin', rin: 'mast', help: 'flu', card: 'rab', rab: 'card', neu: 'sal', sal: 'neu', ost: 'cho', cho: 'ost', pla: 'help' };
  for (const k of ORDER) {
    const c = CH[k]; c.key = k; const t = common(c.st);
    for (const q in c.G || {}) Object.assign(t[q], c.G[q]);
    for (const [q, n, a, kd, e] of c.X) { const [st, ac, rc, d, lv, r, bl, ht] = KIND[kd]; const S = STYLES[c.st], far = /lowK|lowL|round|side|step|front|heel|sweep|spinK|cresc|axe/.test(a) ? S.kr || 0 : (S.r2 || 0) * 0.7; t[q] = M(n, a, st, ac, rc, d, lv, r + far, bl, ht, Object.assign({ mv: mvOf[kd] || 0.25 }, kd === 't' ? { crouch: 1, crush: 'h', w: 0.5 } : null, kd === 'h' ? { ch: 'spin' } : null, e)); }
    for (const q in t) { const i = q.lastIndexOf(','); if (i > 0) { const p = t[q.slice(0, i)]; if (!p) throw new Error(k + ' ' + q); (p.nx = p.nx || {})[q.slice(i + 1)] = q; } }
    for (const q in c.mv) { const m = c.mv[q]; m.sig = q; t[q] = m; }
    const far = { pole: 2.2, blade: 2.0, heavy: 1.9, whip: 2.3, gun: 2.6 }[c.hold] || 1.75;
    t.hs = M(c.hs, c.hsA, 17, 5, 28, 42, 'm', far, -3, 'ws', { w: 0.9, mv: 1.2, armor: 1, fx: 'big', smash: 1 });
    t.ra = M(c.ra, 'raStart', 20, 5, 34, 58, 'm', 1.7, -18, 'ra', { w: 0.6, mv: 1.0, armor: 1, fx: 'big', rage: 1 });
    for (const q in t) t[q].id = q;
    c.t = t;
  }
  const STAGES = [
    { id: 's1', name: '혈관 고속도로', en: 'BLOODSTREAM' }, { id: 's2', name: '폐포 호흡실', en: 'ALVEOLI' }, { id: 's3', name: '림프절 사령부', en: 'LYMPH NODE' },
    { id: 's4', name: '장 점막 협곡', en: 'VILLI CANYON' }, { id: 's5', name: '골수 용광로', en: 'BONE MARROW' }];
  root.BF_DATA = { CH, ORDER, RIVAL, STAGES, STYLES };
})(typeof window !== 'undefined' ? window : globalThis);
